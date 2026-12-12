// Swiggy MCP connector (Food server), with a mock fallback.
//
// Live mode: OAuth 2.1 + PKCE via the MCP SDK's authProvider (it handles dynamic
// client registration). Tokens are kept in .swiggy-auth.json next to this file.
//
// SAFETY: this module never calls place_food_order / confirm_order. Those place
// REAL orders. Checkout in the prototype is simulated.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { UnauthorizedError } from "@modelcontextprotocol/sdk/client/auth.js";
import { MOCK_RESTAURANTS, MOCK_MENUS } from "./data/mockRestaurants.js";

const FOOD_URL = process.env.SWIGGY_FOOD_URL || "https://mcp.swiggy.com/food";
const PORT = process.env.PORT || 5174;
const REDIRECT_URL = `http://localhost:${PORT}/auth/swiggy/callback`;
const AUTH_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".swiggy-auth.json");

const BLOCKED_TOOLS = new Set(["place_food_order", "confirm_order"]);

// ---------- OAuth provider (persists to disk) ----------
function loadAuth() {
  try { return JSON.parse(fs.readFileSync(AUTH_FILE, "utf8")); } catch { return {}; }
}
function saveAuth(patch) {
  const next = { ...loadAuth(), ...patch };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(next, null, 2));
}

let pendingAuthUrl = null;

const authProvider = {
  get redirectUrl() { return REDIRECT_URL; },
  get clientMetadata() {
    return {
      client_name: "Mess Bunk Mode (student prototype)",
      redirect_uris: [REDIRECT_URL],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: "mcp:tools",
    };
  },
  clientInformation: () => loadAuth().client,
  saveClientInformation: (client) => saveAuth({ client }),
  tokens: () => loadAuth().tokens,
  saveTokens: (tokens) => saveAuth({ tokens }),
  redirectToAuthorization: (url) => { pendingAuthUrl = url.toString(); },
  saveCodeVerifier: (codeVerifier) => saveAuth({ codeVerifier }),
  codeVerifier: () => loadAuth().codeVerifier,
  invalidateCredentials: (scope) => {
    console.warn(`Swiggy MCP: Swiggy rejected the saved login (${scope}). Click "Connect Swiggy" in the app to log in again.` +
      " Tip: run only one copy of the server, since two copies renewing the same login can cancel it.");
    const a = loadAuth();
    if (scope === "all") return fs.rmSync(AUTH_FILE, { force: true });
    if (scope === "tokens") delete a.tokens;
    if (scope === "client") delete a.client;
    if (scope === "verifier") delete a.codeVerifier;
    fs.writeFileSync(AUTH_FILE, JSON.stringify(a, null, 2));
  },
};

// ---------- Connection ----------
let client = null;
let transport = null;
let lastError = null;

function newTransport() {
  return new StreamableHTTPClientTransport(new URL(FOOD_URL), { authProvider });
}

export async function connect() {
  if (client) return { connected: true };
  transport = newTransport();
  const c = new Client({ name: "mess-bunk-mode", version: "0.1.0" });
  try {
    await c.connect(transport);
    client = c;
    lastError = null;
    return { connected: true };
  } catch (e) {
    if (e instanceof UnauthorizedError || pendingAuthUrl) return { connected: false, authUrl: pendingAuthUrl };
    lastError = e.code === 429 ? "Swiggy rate limit (HTTP 429): retrying automatically" : `${e.code ? `HTTP ${e.code}: ` : ""}${e.message}`;
    return { connected: false, error: lastError };
  }
}

/** Starts login. Returns the Swiggy authorization URL to open in the browser. */
export async function startLogin() {
  pendingAuthUrl = null;
  const r = await connect();
  return r.connected ? { connected: true } : { authUrl: pendingAuthUrl, error: r.error };
}

/** Called by the OAuth redirect. */
export async function finishLogin(code) {
  if (!transport) transport = newTransport();
  await transport.finishAuth(code);
  client = null;
  return connect();
}

export function logout() {
  authProvider.invalidateCredentials("all");
  client = null;
  delivery = null;
  cache.clear();
  fs.rmSync(CACHE_FILE, { force: true });
}

// If a saved login exists but the connection failed (e.g. Swiggy rate limit at startup),
// try again on the next request, at most every 30 s.
let lastReconnect = 0;
async function ensureClient() {
  if (client || !loadAuth().tokens || Date.now() - lastReconnect < 30_000) return;
  lastReconnect = Date.now();
  await connect();
}

export const reconnectIfNeeded = () => ensureClient().catch(() => {});

export function status() {
  return { mode: client ? "live" : "mock", connected: !!client, hasSavedLogin: !!loadAuth().tokens, deliveringTo: deliveryLabel(), lastError };
}

async function callTool(name, args) {
  if (BLOCKED_TOOLS.has(name)) throw new Error(`${name} is blocked in this prototype (it places real orders).`);
  if (!client) throw new Error("Swiggy MCP not connected");
  let res;
  try {
    res = await client.callTool({ name, arguments: args });
  } catch (e) {
    if (e.code !== 429 && !/fetch failed|ECONNRESET/i.test(e.message)) throw e;
    await new Promise((r) => setTimeout(r, 2500)); // rate limited: wait, then retry once
    res = await client.callTool({ name, arguments: args });
  }
  const sc = res.structuredContent;
  if (res.isError || sc?.success === false) {
    const msg = sc?.error?.message || res.content?.map((c) => c.text).join(" ") || "Swiggy MCP error";
    throw new Error(`${name}: ${msg}`);
  }
  if (sc) return sc.data ?? sc;
  // Fallback: some servers only return text content containing JSON.
  const text = res.content?.find((c) => c.type === "text")?.text;
  try { const j = JSON.parse(text); return j.data ?? j; } catch { return { text }; }
}

// ---------- Normalised API used by the app ----------
export const CAMPUS = {
  lat: Number(process.env.CAMPUS_LAT || 12.8406), // VIT Chennai (Vandalur); only used in mock mode
  lng: Number(process.env.CAMPUS_LNG || 80.1534),
};

// Swiggy's menu and cart tools require a saved address (addressId), not coordinates.
// We pick the account's address tagged "college"/"hostel", else Swiggy's default.
// Override with SWIGGY_ADDRESS_ID in .env.
let delivery = null; // { id, tag }
async function ensureAddress() {
  if (delivery) return delivery;
  if (process.env.SWIGGY_ADDRESS_ID) return (delivery = { id: process.env.SWIGGY_ADDRESS_ID, tag: "configured" });
  const d = await callTool("get_addresses", {});
  const list = d.addresses || [];
  const campus = list.find((a) => /college|hostel|campus|university|institute/i.test(`${a.addressTag} ${a.addressCategory}`));
  const pick = campus || list.find((a) => a.id === d.resolution?.defaultAddressId) || list[0];
  if (!pick) throw new Error("No saved address on this Swiggy account. Add your hostel address in the Swiggy app first.");
  return (delivery = { id: pick.id, tag: pick.addressTag || pick.addressCategory || "saved address" });
}
const where = async () => ({ addressId: (await ensureAddress()).id });

// For the data harvester (swiggyData.js): one read-only call, live only.
export const isLive = () => !!client;
export async function liveCall(name, args) {
  await ensureClient();
  return callTool(name, args);
}
export const homeAddress = where;
export const deliveryLabel = () => delivery?.tag || null;

// Cache of live Swiggy results, kept on disk. If Swiggy rate-limits or fails
// mid-demo, we serve the last good result instead of an error.
const CACHE_FILE = path.join(path.dirname(AUTH_FILE), ".swiggy-cache.json");
const cache = new Map(Object.entries((() => { try { return JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")); } catch { return {}; } })()));
let saveTimer = null;
const persistCache = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => fs.writeFileSync(CACHE_FILE, JSON.stringify(Object.fromEntries(cache))), 500);
};
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  try {
    const v = await fn();
    cache.set(key, { t: Date.now(), v });
    persistCache();
    return v;
  } catch (e) {
    lastError = e.message;
    if (hit) return { ...hit.v, stale: true };
    throw e;
  }
}
const HOUR = 60 * 60_000;

export async function searchRestaurants(query) {
  await ensureClient();
  if (!client) return { source: "mock", restaurants: MOCK_RESTAURANTS };
  return cached(`s:${query}`, HOUR, async () => {
    const d = await callTool("search_restaurants", { query, ...(await where()) });
    const restaurants = (d.restaurants || []).map((r) => ({
      id: String(r.id),
      name: r.name,
      cuisines: r.cuisines || [],
      rating: r.avgRating,
      etaMin: r.deliveryTimeMinutes,
      distanceKm: r.distanceKm,
      open: (r.availabilityStatus || "OPEN") === "OPEN",
    }));
    return { source: "swiggy-mcp", restaurants };
  });
}

export function flattenMenu(categories = []) {
  const items = [];
  for (const c of categories) {
    for (const it of c.items || []) items.push({ ...it, category: c.title });
    for (const sc of c.subcategories || []) for (const it of sc.items || []) items.push({ ...it, category: sc.title });
  }
  return items;
}

export async function getMenu(restaurantId) {
  if (!client || restaurantId.startsWith("mock_")) return { source: "mock", items: MOCK_MENUS[restaurantId] || [] };
  return cached(`m:${restaurantId}`, HOUR, async () => {
    const addr = await where();
    let categories = [], restaurant = null;
    for (let page = 1; page <= 2; page++) { // mains are often past the first page
      const d = await callTool("get_restaurant_menu", { restaurantId, ...addr, page, pageSize: 8 });
      restaurant ??= d.restaurant;
      categories = categories.concat(d.categories || []);
      if (!d.hasMore) break;
    }
    const byName = new Map(); // the same dish often appears in several categories
    for (const i of flattenMenu(categories)) {
      if (i.inStock === false || typeof i.price !== "number" || byName.has(i.name)) continue;
      byName.set(i.name, { id: String(i.id), name: i.name, price: i.price, isVeg: !!i.isVeg, isBestseller: !!i.isBestseller, category: i.category, simple: !i.hasVariants && !i.hasAddons });
    }
    return { source: "swiggy-mcp", restaurant, items: [...byName.values()] };
  });
}

// A pool deal should be a proper dinner that can go straight into the cart:
// no drinks/sides/desserts, at least ₹70, and no variants/add-ons to choose.
const NOT_A_MEAL = /chocolate|cake|roti|naan|kulcha|beverage|drink|mojito|mocktail|cooler|soda|tea|coffee|sprite|coke|pepsi|thums|fanta|water|juice|lassi|shake|dessert|sweet|ice ?cream|brownie|add.?on|extra|dip|sauce|chutney|raita|salad|papad|boiled egg|side/i;
const MEAL_WORDS = /roll|wrap|biryani|kuska|pulao|rice|thali|meal|combo|bowl|noodle|paratha|dosa|burger|pizza|curry|masala|shawarma|momo|sandwich/i;
export const mealRank = (i) => (MEAL_WORDS.test(i.name) ? 2 : MEAL_WORDS.test(i.category || "") ? 1 : 0) + (i.isBestseller ? 1 : 0);
export const isMeal = (i) => i.simple !== false && i.price >= 70 && !NOT_A_MEAL.test(`${i.name} ${i.category || ""}`);

/**
 * Curated pool deals: a few restaurants × their best items under budget.
 * Concentrating orders on 3–5 restaurants is what makes batching possible.
 */
export async function getDeals(opts = {}) {
  const { budget = 150, diet = "any" } = opts;
  await ensureClient();
  if (!client) return findDeals(opts);
  const key = `d:${budget}:${diet}`;
  try {
    const r = await findDeals(opts);
    if (r.deals.length) { cache.set(key, { t: Date.now(), v: r }); persistCache(); return r; }
    throw new Error("No live deals found");
  } catch (e) {
    lastError = e.message;
    const hit = cache.get(key);
    if (hit) return { ...hit.v, stale: true };
    return { ...(await findDeals({ ...opts, forceMock: true })), liveError: e.message };
  }
}

async function findDeals({ budget = 150, diet = "any", forceMock = false, queries = ["rolls", "biryani", "fried rice", "thali", "dosa", "burger", "pizza", "momos"] } = {}) {
  const seen = new Set();
  const deals = [];
  let restaurantsUsed = 0;
  let source = "mock";
  for (const q of queries) {
    if (restaurantsUsed >= 4) break;
    const { restaurants, source: s } = forceMock ? { restaurants: MOCK_RESTAURANTS, source: "mock" } : await searchRestaurants(q);
    source = s;
    // Try up to 3 candidates per cuisine; prefer organic results over sponsored "(Ad)" ones.
    const candidates = restaurants.filter((x) => x.open && !seen.has(x.id))
      .sort((a, b) => /\(Ad\)/.test(a.name) - /\(Ad\)/.test(b.name)).slice(0, 3);
    for (const r of candidates) {
      seen.add(r.id);
      try {
        const { items } = forceMock ? { items: MOCK_MENUS[r.id] || [] } : await getMenu(r.id);
        const picks = items
          .filter((i) => i.price <= budget && (diet === "any" || (diet === "veg" ? i.isVeg : !i.isVeg)))
          .filter(isMeal)
          .sort((a, b) => (mealRank(b) - mealRank(a)) || (b.price - a.price))
          .slice(0, 2);
        if (!picks.length) continue;
        picks.forEach((i) => deals.push({ restaurant: { ...r, name: r.name.replace(/\s*\(Ad\)$/, "") }, item: i }));
        restaurantsUsed++;
        break; // one restaurant per cuisine keeps the pool varied
      } catch (e) {
        lastError = e.message;
      }
    }
  }
  return { source, deals };
}

/** Real coupons Swiggy offers for this restaurant at the delivery address (read-only). */
export async function getCoupons(restaurantId) {
  await ensureClient();
  if (!client || restaurantId.startsWith("mock_")) {
    return { source: "mock", coupons: [{ code: "CAMPUS50", title: "50% off up to ₹100", description: "Sample coupon (mock mode)" }] };
  }
  return cached(`c:${restaurantId}`, HOUR, async () => {
    const d = await callTool("fetch_food_coupons", { restaurantId, ...(await where()) });
    const raw = d.coupons || d.availableCoupons || d.applicableCoupons || d.data?.coupons || (Array.isArray(d) ? d : []);
    const coupons = raw.slice(0, 4).map((c) => ({
      code: c.couponCode || c.code || c.coupon_code || "",
      title: c.title || c.header || c.offerText || c.description || "",
      description: c.description || c.subTitle || c.tnc?.[0] || "",
      applicable: c.applicable ?? c.isApplicable ?? null,
    })).filter((c) => c.code || c.title);
    return { source: "swiggy-mcp", coupons };
  });
}

/** Empties the user's real Swiggy cart (explicit button in demo controls). */
export async function clearCart() {
  if (!client) return { source: "mock", cleared: true };
  await callTool("flush_food_cart", {});
  return { source: "swiggy-mcp", cleared: true };
}

/** Builds a REAL Swiggy cart (no order is placed) and returns Swiggy's pricing. */
export async function buildCart(restaurant, item, quantity = 1) {
  await ensureClient();
  if (!client || restaurant.id.startsWith("mock_")) {
    const itemTotal = item.price * quantity;
    const taxes = Math.round(itemTotal * 0.05) + 18;
    return { source: "mock", pricing: { item_total: itemTotal, delivery_charge: 35, taxes_and_charges: taxes, to_pay: itemTotal + 35 + taxes } };
  }
  const d = await callTool("update_food_cart", {
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    ...(await where()),
    cartItems: [{ menu_item_id: item.id, quantity }],
  });
  const cart = d.data || d;
  if (!cart.pricing) throw new Error(cart.statusMessage || cart.modifier_issue || "Swiggy didn't return cart pricing");
  return { source: "swiggy-mcp", cartId: cart.cart_id, items: cart.items, pricing: cart.pricing, offers: cart.offers, note: cart.modifier_issue };
}
