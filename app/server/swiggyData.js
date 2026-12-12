// Swiggy data harvester: sweeps Swiggy MCP around a campus and keeps a snapshot on disk.
//
// Why: one sweep (~1 min) gives the whole picture of food supply around campus
// (restaurants, ratings, ETAs, distances, cuisines, dish prices, offers). The app then
// reads the snapshot instead of calling Swiggy on every screen, so the pool loads
// instantly, rate limits stop mattering, and the demo still shows real Swiggy data
// if the login expires mid-recording.
//
// SAFETY: read-only tools only (allow-list below). No cart, order, address or payment tool.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as swiggy from "./swiggy.js";

const READ_ONLY = new Set(["search_restaurants", "search_menu", "get_restaurant_menu", "fetch_food_coupons"]);
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "swiggy-data");
fs.mkdirSync(DIR, { recursive: true });
const CAMPUS_FILE = path.join(DIR, "campuses.json");

// Cuisines students order at dinner, and dishes whose prices we compare.
const RESTAURANT_QUERIES = ["biryani", "rolls", "fried rice", "thali", "dosa", "pizza", "burger", "momos", "north indian", "chinese", "shawarma", "paratha", "meals", "south indian"];
const DISH_QUERIES = ["chicken biryani", "veg biryani", "paneer roll", "chicken roll", "veg fried rice", "chicken fried rice", "veg thali", "masala dosa", "veg momos", "chicken momos", "paneer butter masala", "chole bhature"];
// Other campuses get a lighter sweep (search only) to keep the call count low.
const LIGHT_RESTAURANT_QUERIES = RESTAURANT_QUERIES.slice(0, 8);
const LIGHT_DISH_QUERIES = ["chicken biryani", "veg biryani", "paneer roll", "veg fried rice", "veg thali", "masala dosa"];
const MENUS_FOR_TOP = 8; // full menus for the 8 best candidates on the home campus
const GAP_MS = 900; // pause between calls, to stay under Swiggy's rate limit

const DEFAULT_CAMPUSES = [
  { id: "home", name: process.env.CAMPUS_NAME || "Our campus", lat: Number(process.env.CAMPUS_LAT || 12.8406), lng: Number(process.env.CAMPUS_LNG || 80.1534), home: true },
  { id: "iitm", name: "IIT Madras", lat: 12.9916, lng: 80.2336 },
  { id: "anna", name: "Anna University, Guindy", lat: 13.0108, lng: 80.2354 },
  { id: "srm", name: "SRM, Kattankulathur", lat: 12.8231, lng: 80.0444 },
];

export function campuses() {
  try { return JSON.parse(fs.readFileSync(CAMPUS_FILE, "utf8")); } catch { return DEFAULT_CAMPUSES; }
}
export function saveCampuses(list) {
  const clean = list
    .filter((c) => c.name && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng)))
    .map((c, i) => ({ id: c.id || `c${Date.now()}${i}`, name: String(c.name).slice(0, 60), lat: Number(c.lat), lng: Number(c.lng), home: !!c.home }));
  if (!clean.some((c) => c.home) && clean[0]) clean[0].home = true;
  fs.writeFileSync(CAMPUS_FILE, JSON.stringify(clean, null, 2));
  return clean;
}

const snapFile = (id) => path.join(DIR, `${id.replace(/[^\w-]/g, "")}.json`);
export function snapshot(id) {
  try { return JSON.parse(fs.readFileSync(snapFile(id), "utf8")); } catch { return null; }
}
export const homeCampus = () => campuses().find((c) => c.home) || campuses()[0];
export const homeSnapshot = () => snapshot(homeCampus().id);

// ---------- Normalisers (tolerant: Swiggy's field names vary by tool) ----------
const num = (v) => {
  const n = typeof v === "string" ? parseFloat(v.replace(/[^\d.]/g, "")) : v;
  return Number.isFinite(n) ? n : null;
};
const offerText = (r) => {
  const o = r.aggregatedDiscountInfoV3 || r.aggregatedDiscountInfo || r.offer || r.discount || r.offers || r.discountInfo;
  if (!o) return null;
  if (typeof o === "string") return o;
  if (Array.isArray(o)) return o[0] ? (typeof o[0] === "string" ? o[0] : o[0].header || o[0].title || o[0].description || null) : null;
  return [o.header, o.subHeader].filter(Boolean).join(" ") || o.title || o.description || null;
};
function normRestaurant(r) {
  const rawName = String(r.name || r.restaurantName || "");
  return {
    id: String(r.id ?? r.restaurantId),
    name: rawName.replace(/\s*\(Ad\)\s*$/, ""),
    sponsored: /\(Ad\)\s*$/.test(rawName) || !!(r.isAd || r.promoted || r.sponsored),
    cuisines: Array.isArray(r.cuisines) ? r.cuisines : String(r.cuisines || "").split(",").map((x) => x.trim()).filter(Boolean),
    rating: round(num(r.avgRating ?? r.rating), 1),
    ratingCount: r.totalRatingsString ?? r.totalRatings ?? r.ratingCount ?? null,
    etaMin: num(r.deliveryTimeMinutes ?? r.sla?.deliveryTime ?? r.eta),
    distanceKm: round(num(r.distanceKm ?? r.sla?.lastMileTravel ?? r.distance), 1),
    costForTwo: num(r.costForTwo ?? r.costForTwoMessage),
    area: r.areaName ?? r.locality ?? r.area ?? null,
    offer: offerText(r),
    pureVeg: r.veg ?? r.isPureVeg ?? r.pureVeg ?? null,
    open: (r.availabilityStatus || "OPEN") === "OPEN" && r.isOpen !== false && r.open !== false,
  };
}
function normDish(x, parent = {}) {
  const r = x.restaurant || x.restaurantInfo || parent;
  return {
    id: String(x.id ?? x.itemId ?? x.menu_item_id ?? ""),
    name: x.name ?? x.itemName ?? "",
    price: num(x.price ?? x.finalPrice ?? x.defaultPrice),
    isVeg: !!(x.isVeg ?? x.veg),
    isBestseller: !!x.isBestseller,
    restaurantId: String(r.id ?? x.restaurantId ?? ""),
    restaurantName: String(r.name ?? x.restaurantName ?? "").replace(/\s*\(Ad\)\s*$/, ""),
  };
}
function dishesFrom(d) {
  const flat = d.items || d.dishes || d.menuItems || d.results;
  if (Array.isArray(flat)) return flat.map((x) => normDish(x));
  const groups = d.restaurants || d.data || [];
  return (Array.isArray(groups) ? groups : []).flatMap((g) => (g.items || g.dishes || g.menuItems || []).map((x) => normDish(x, g)));
}
function couponsFrom(d) {
  const raw = d.coupons || d.availableCoupons || d.applicableCoupons || d.data?.coupons || (Array.isArray(d) ? d : []);
  return raw.slice(0, 6).map((c) => ({
    code: c.couponCode || c.code || c.coupon_code || "",
    title: c.title || c.header || c.offerText || c.description || "",
  })).filter((c) => c.code || c.title);
}

// ---------- Harvest job ----------
let job = { running: false };
export const jobStatus = () => job;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sample = (v) => JSON.stringify(v).slice(0, 4000); // a raw sample of each tool's reply, for checking field names

async function call(name, args) {
  if (!READ_ONLY.has(name)) throw new Error(`${name} is not a read-only tool`);
  if (job.calls) await sleep(GAP_MS);
  job.calls++;
  return swiggy.liveCall(name, args);
}

/** Starts a sweep in the background. which = "home" | "all". */
export function startHarvest(which = "home") {
  if (job.running) return job;
  if (!swiggy.isLive()) throw new Error("Connect Swiggy first (top right): the sweep reads live Swiggy data.");
  const list = which === "all" ? campuses() : [homeCampus()];
  job = { running: true, which, startedAt: Date.now(), calls: 0, errors: [], done: 0, total: 0, step: "Starting…", campuses: list.map((c) => c.name) };
  (async () => {
    try {
      for (const c of list) await harvestCampus(c);
      job.step = "Done";
    } catch (e) {
      job.errors.push(e.message);
      job.step = `Stopped: ${e.message}`;
    } finally {
      job.running = false;
      job.finishedAt = Date.now();
    }
  })();
  return job;
}

async function harvestCampus(campus) {
  const home = !!campus.home;
  const rq = home ? RESTAURANT_QUERIES : LIGHT_RESTAURANT_QUERIES;
  const dq = home ? DISH_QUERIES : LIGHT_DISH_QUERIES;
  job.total += rq.length + dq.length + (home ? MENUS_FOR_TOP + 6 : 0);
  // Home campus: search by the saved delivery address, so results match what can be delivered.
  // Other campuses: search by coordinates.
  const at = home ? await swiggy.homeAddress() : { latitude: campus.lat, longitude: campus.lng };
  const snap = { campus, at: Date.now(), restaurants: {}, hits: {}, dishes: {}, menus: {}, coupons: {}, samples: {}, errors: [] };
  const step = (s) => { job.step = `${campus.name}: ${s}`; };
  const safe = async (label, fn) => {
    try { return await fn(); } catch (e) { snap.errors.push(`${label}: ${e.message}`); job.errors.push(`${campus.name} · ${label}: ${e.message}`); return null; } finally { job.done++; }
  };

  for (const q of rq) {
    step(`restaurants for "${q}"`);
    await safe(`search_restaurants ${q}`, async () => {
      const d = await call("search_restaurants", { query: q, ...at });
      snap.samples.search_restaurants ??= sample(d);
      const list = (d.restaurants || d.data || []).map(normRestaurant).filter((r) => r.id && r.id !== "undefined");
      snap.hits[q] = list.map((r) => r.id);
      for (const r of list) snap.restaurants[r.id] = { ...snap.restaurants[r.id], ...r, queries: [...new Set([...(snap.restaurants[r.id]?.queries || []), q])] };
    });
  }
  for (const q of dq) {
    step(`dish prices for "${q}"`);
    await safe(`search_menu ${q}`, async () => {
      const d = await call("search_menu", { query: q, ...at });
      snap.samples.search_menu ??= sample(d);
      let list = dishesFrom(d).filter((x) => x.price);
      const med = median(list.map((x) => x.price));
      if (med > 2000) list = list.map((x) => ({ ...x, price: x.price / 100 })); // paise → rupees, if needed
      snap.dishes[q] = list;
    });
  }
  if (home) {
    const top = rankRestaurants(Object.values(snap.restaurants), {}).slice(0, MENUS_FOR_TOP);
    for (const r of top) {
      step(`menu of ${r.name}`);
      await safe(`menu ${r.name}`, async () => {
        let categories = [];
        for (let page = 1; page <= 2; page++) {
          const d = await call("get_restaurant_menu", { restaurantId: r.id, ...at, page, pageSize: 8 });
          snap.samples.get_restaurant_menu ??= sample(d);
          categories = categories.concat(d.categories || []);
          if (!d.hasMore) break;
        }
        const byName = new Map();
        for (const i of swiggy.flattenMenu(categories)) {
          if (i.inStock === false || typeof i.price !== "number" || byName.has(i.name)) continue;
          byName.set(i.name, { id: String(i.id), name: i.name, price: i.price, isVeg: !!i.isVeg, isBestseller: !!i.isBestseller, category: i.category, simple: !i.hasVariants && !i.hasAddons });
        }
        snap.menus[r.id] = [...byName.values()];
      });
    }
    for (const r of top.slice(0, 6)) {
      step(`offers at ${r.name}`);
      await safe(`coupons ${r.name}`, async () => {
        const d = await call("fetch_food_coupons", { restaurantId: r.id, ...at });
        snap.samples.fetch_food_coupons ??= sample(d);
        snap.coupons[r.id] = couponsFrom(d);
      });
    }
  }
  // Keep the last good snapshot if this sweep found nothing (e.g. rate-limited throughout).
  if (Object.keys(snap.restaurants).length) fs.writeFileSync(snapFile(campus.id), JSON.stringify(snap));
  else throw new Error(`no restaurants returned for ${campus.name} (${snap.errors[0] || "empty result"})`);
}

// ---------- Analysis ----------
function median(xs) {
  const a = xs.filter((x) => x != null).sort((p, q) => p - q);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
const round = (x, d = 0) => (x == null ? null : Math.round(x * 10 ** d) / 10 ** d);

/**
 * Scores restaurants for a hostel pool: good rating, fast, close, enough meals under
 * budget, an active offer. Organic results beat sponsored ones on ties.
 */
function rankRestaurants(list, menus, budget = 150) {
  return list
    .filter((r) => r.open)
    .map((r) => {
      const meals = (menus[r.id] || []).filter((i) => i.price <= budget && swiggy.isMeal(i)).length;
      const parts = {
        rating: r.rating ? Math.max(0, Math.min(30, (r.rating - 3.5) * 20)) : 8,
        speed: r.etaMin ? Math.max(0, 40 - r.etaMin) * 0.8 : 6,
        near: r.distanceKm != null ? Math.max(0, 5 - r.distanceKm) * 3 : 5,
        reach: Math.min((r.queries || []).length, 5) * 2, // shows up for many dinner searches
        menu: Math.min(meals, 8) * 2,
        offer: r.offer ? 5 : 0,
      };
      const score = Object.values(parts).reduce((s, v) => s + v, 0) - (r.sponsored ? 1 : 0);
      return { ...r, meals, score: Math.round(score), parts };
    })
    .sort((a, b) => b.score - a.score);
}

/** The pool's restaurants: top-ranked, one per main cuisine, with meals under budget. */
function poolPicks(snap, budget = 150, n = 4) {
  const ranked = rankRestaurants(Object.values(snap.restaurants), snap.menus, budget).filter((r) => r.meals > 0);
  const picks = [], cuisines = new Set();
  for (const r of ranked) {
    const main = (r.cuisines[0] || r.queries?.[0] || "").toLowerCase();
    if (cuisines.has(main)) continue;
    cuisines.add(main);
    picks.push(r);
    if (picks.length === n) break;
  }
  return picks.map((r) => ({
    id: r.id, name: r.name, cuisines: r.cuisines.slice(0, 3), rating: r.rating, etaMin: r.etaMin, distanceKm: r.distanceKm, offer: r.offer, meals: r.meals, score: r.score,
    why: [
      r.rating && `${r.rating}★`,
      r.etaMin && `${r.etaMin} min`,
      r.distanceKm != null && `${round(r.distanceKm, 1)} km`,
      `${r.meals} meal${r.meals === 1 ? "" : "s"} ≤ ₹${budget}`,
      r.offer,
      (r.queries || []).length > 1 && `found in ${(r.queries || []).length} dinner searches`,
    ].filter(Boolean),
  }));
}

/** Pool deals built from the snapshot: no Swiggy calls needed. */
export function dealsFromSnapshot({ budget = 150, diet = "any" } = {}) {
  const snap = homeSnapshot();
  if (!snap || !Object.keys(snap.menus || {}).length) return null;
  const deals = [];
  for (const p of poolPicks(snap, budget)) {
    const r = snap.restaurants[p.id];
    const picks = (snap.menus[p.id] || [])
      .filter((i) => i.price <= budget && (diet === "any" || (diet === "veg" ? i.isVeg : !i.isVeg)))
      .filter(swiggy.isMeal)
      .sort((a, b) => (swiggy.mealRank(b) - swiggy.mealRank(a)) || (b.price - a.price))
      .slice(0, 2);
    picks.forEach((item) => deals.push({
      restaurant: { id: r.id, name: r.name, cuisines: r.cuisines, rating: r.rating, etaMin: r.etaMin, distanceKm: r.distanceKm, open: r.open, offer: r.offer },
      item,
    }));
  }
  return deals.length ? { deals, snapshotAt: snap.at } : null;
}

/** Everything the "Swiggy data" dashboard shows, for one campus snapshot. */
export function summarize(snap, budget = 150) {
  if (!snap) return null;
  const rs = Object.values(snap.restaurants);
  const open = rs.filter((r) => r.open);
  const cuisineCount = {};
  for (const r of open) for (const c of r.cuisines.slice(0, 3)) cuisineCount[c] = (cuisineCount[c] || 0) + 1;
  const allDishes = Object.values(snap.dishes || {}).flat();
  const dishPrices = Object.entries(snap.dishes || {}).map(([q, list]) => {
    const ps = list.map((x) => x.price).filter(Boolean);
    return { dish: q, n: ps.length, restaurants: new Set(list.map((x) => x.restaurantId)).size, median: round(median(ps)), min: ps.length ? Math.min(...ps) : null, underBudget: ps.filter((p) => p <= budget).length };
  }).filter((d) => d.n);
  const menuItems = Object.values(snap.menus || {}).flat();
  return {
    campus: snap.campus,
    at: snap.at,
    restaurants: rs.length,
    open: open.length,
    sponsored: rs.filter((r) => r.sponsored).length,
    medianRating: round(median(open.map((r) => r.rating)), 1),
    rated4plus: open.filter((r) => r.rating >= 4).length,
    medianEta: round(median(open.map((r) => r.etaMin))),
    medianKm: round(median(open.map((r) => r.distanceKm)), 1),
    within3km: open.filter((r) => r.distanceKm != null && r.distanceKm <= 3).length,
    withOffer: open.filter((r) => r.offer).length,
    medianCostForTwo: round(median(open.map((r) => r.costForTwo))),
    pureVeg: open.filter((r) => r.pureVeg === true).length,
    cuisines: Object.entries(cuisineCount).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, count]) => ({ name, count })),
    dishPrices,
    dishesSeen: allDishes.length,
    medianDishPrice: round(median(allDishes.map((x) => x.price))),
    shareUnderBudget: allDishes.length ? round((allDishes.filter((x) => x.price <= budget).length / allDishes.length) * 100) : null,
    menusRead: Object.keys(snap.menus || {}).length,
    menuItems: menuItems.length,
    coupons: Object.entries(snap.coupons || {}).flatMap(([id, cs]) => cs.map((c) => ({ ...c, restaurant: snap.restaurants[id]?.name }))).slice(0, 8),
    picks: Object.keys(snap.menus || {}).length ? poolPicks(snap, budget) : [],
    topRated: open.filter((r) => r.rating).sort((a, b) => b.rating - a.rating || (a.etaMin || 99) - (b.etaMin || 99)).slice(0, 8)
      .map(({ id, name, rating, etaMin, distanceKm, cuisines, offer }) => ({ id, name, rating, etaMin, distanceKm, cuisines: cuisines.slice(0, 2), offer })),
    errors: snap.errors?.length || 0,
  };
}

/** The dashboard payload: home summary + one comparison row per swept campus. */
export function overview() {
  const list = campuses();
  const rows = list.map((c) => {
    const s = summarize(snapshot(c.id));
    return s ? {
      id: c.id, name: c.name, home: !!c.home, at: s.at, restaurants: s.open, medianRating: s.medianRating, medianEta: s.medianEta, medianKm: s.medianKm,
      within3km: s.within3km, withOffer: s.withOffer, medianDishPrice: s.medianDishPrice, shareUnderBudget: s.shareUnderBudget,
      biryani: s.dishPrices.find((d) => d.dish === "chicken biryani")?.median ?? null,
    } : { id: c.id, name: c.name, home: !!c.home, at: null };
  });
  return { live: swiggy.isLive(), job, campuses: list, home: summarize(homeSnapshot()), compare: rows };
}
