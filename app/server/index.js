import "dotenv/config";
import express from "express";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SAMPLE_MENU, DISH_AVERSION, DAYS } from "./data/seed.js";
import { scoreWeek, scoreMeal, dishAversion, forecastOrders, fitForecast, pearson, economics, analyseSurvey, parseCSV, POOL_MIN_ORDERS } from "./skipScore.js";
import * as swiggy from "./swiggy.js";
import * as swiggyData from "./swiggyData.js";
import { readMenuPhoto, engineStatus } from "./menuReader.js";

const PORT = process.env.PORT || 5174;
const WEB_URL = process.env.WEB_URL || "http://localhost:5173";
const DIR = path.dirname(fileURLToPath(import.meta.url));
const STATE_FILE = path.join(DIR, ".state.json");

// ---------- Persistent app state ----------
const defaults = {
  menu: SAMPLE_MENU,
  hostelSize: 400,
  contextByDay: {},
  survey: null, // output of analyseSurvey
  gateLog: [], // [{ day, date, orders }]
  ratings: [], // next-morning 👍/👎 on mess dinners: [{ dish, vote: "up"|"down", t }]
  hostels: [ // campus view; all hostels share the mess menu (same caterer) in this prototype
    { name: "Hostel A", size: 450 },
    { name: "Hostel B", size: 380 },
    { name: "Hostel C", size: 400 },
    { name: "Hostel D", size: 520 },
  ],
  forecastParams: { baseRate: 0.04, maxRate: 0.3 },
};
let state = { ...defaults };
try { state = { ...defaults, ...JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) }; } catch {}
const save = () => fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));

// Dish aversion = seed list, overridden by the survey, then nudged by next-morning ratings.
// Each rating counts like one survey answer against a prior weight of 5.
const PRIOR_WEIGHT = 5;
const aversionMap = () => {
  const map = { ...DISH_AVERSION, ...(state.survey?.aversion || {}) };
  const byDish = {};
  for (const r of state.ratings) (byDish[r.dish] ??= { up: 0, down: 0 })[r.vote]++;
  for (const [dish, { up, down }] of Object.entries(byDish)) {
    const prior = dishAversion(dish, map);
    map[dish] = +((prior * PRIOR_WEIGHT + down) / (PRIOR_WEIGHT + up + down)).toFixed(3);
  }
  return map;
};
const ratingSummary = (dish) => {
  const rs = state.ratings.filter((r) => r.dish === dish);
  return { up: rs.filter((r) => r.vote === "up").length, down: rs.filter((r) => r.vote === "down").length };
};
let lastDeals = state.lastDeals || []; // the pool's curated restaurant/item list, used by rider + restaurant views
const scores = () => scoreWeek(state.menu, { aversionMap: aversionMap(), contextByDay: state.contextByDay });
const todayKey = () => DAYS[(new Date().getDay() + 6) % 7];

// ---------- Pool simulation (in memory) ----------
// Other students joining is simulated; the user's own order is real data in the flow.
const pools = new Map();
function getPool(day) {
  const s = scores().find((x) => x.day === day);
  if (!s) return null;
  if (!pools.has(day)) {
    pools.set(day, {
      day,
      hostel: state.menu.hostel || "Hostel C",
      createdAt: Date.now(),
      cutoffAt: Date.now() + 15 * 60_000, // demo: 15-minute window
      cutoffLabel: "7:45 pm",
      dropLabel: "8:30 pm",
      gate: "Gate 2",
      seed: 6, // demo: starts below the 10-order threshold, then climbs so the unlock happens on camera
      target: forecastOrders(s.score, state.hostelSize, state.forecastParams),
      orders: [],
    });
  }
  const p = pools.get(day);
  const simulated = Math.min(p.target, p.seed + Math.floor((Date.now() - p.createdAt) / 3000));
  const count = simulated + p.orders.length;
  const { orders, ...pub } = p; // never expose other students' names/rooms
  return {
    ...pub,
    score: s.score,
    menu: s.menu,
    worstDish: s.worstDish,
    open: s.poolOpen,
    count,
    minOrders: POOL_MIN_ORDERS,
    unlocked: count >= POOL_MIN_ORDERS,
    secondsLeft: Math.max(0, Math.round((p.cutoffAt - Date.now()) / 1000)),
    trips: batchedTrips(count),
  };
}

// Same rule as the rider view: orders split across the pool's restaurants, ≤6 bags per trip.
function batchedTrips(count) {
  const n = Math.max(1, new Set(lastDeals.map((d) => d.restaurant.id)).size || 4);
  const used = Math.min(n, count);
  return used ? used * Math.ceil(Math.ceil(count / used) / 6) : 0;
}

// ---------- App ----------
const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.text({ type: ["text/csv", "text/plain"], limit: "5mb" }));
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

const wrap = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => {
  console.error(e);
  res.status(500).json({ error: e.message });
});

app.get("/api/status", wrap(async (req, res) => {
  await swiggy.reconnectIfNeeded();
  res.json({ swiggy: swiggy.status(), campus: swiggy.CAMPUS, today: todayKey() });
}));

// Menu
app.get("/api/menu", (req, res) => res.json(state.menu));
app.post("/api/menu", (req, res) => { state.menu = req.body; pools.clear(); save(); res.json(state.menu); });
app.get("/api/menu/engine", wrap(async (req, res) => res.json(await engineStatus())));
app.post("/api/menu/sample", (req, res) => { state.menu = SAMPLE_MENU; pools.clear(); save(); res.json(state.menu); });
app.post("/api/menu/photo", upload.single("photo"), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No photo uploaded" });
  const menu = await readMenuPhoto(req.file.buffer, req.file.mimetype);
  if (!menu.days?.length) return res.status(422).json({ error: "Couldn't find a menu in that photo" });
  state.menu = { ...menu, hostel: menu.hostel || state.menu.hostel };
  pools.clear();
  save();
  res.json(state.menu);
}));

// Skip Score
app.get("/api/scores", (req, res) => {
  res.json({
    hostelSize: state.hostelSize,
    contextByDay: state.contextByDay,
    days: scores().map((s) => ({ ...s, forecast: forecastOrders(s.score, state.hostelSize, state.forecastParams), ratings: ratingSummary(dishKey(s.worstDish)) })),
  });
});
app.post("/api/settings", (req, res) => {
  const { hostelSize, contextByDay } = req.body;
  if (hostelSize) state.hostelSize = Number(hostelSize);
  if (contextByDay) state.contextByDay = contextByDay;
  pools.clear();
  save();
  res.json({ ok: true });
});

// Research data
app.post("/api/survey", (req, res) => {
  const analysis = analyseSurvey(String(req.body || ""));
  if (!analysis.responses) return res.status(400).json({ error: "No responses found in CSV" });
  state.survey = analysis;
  pools.clear();
  save();
  res.json(analysis);
});
app.post("/api/gatelog", (req, res) => {
  // Accepts research/gate-log-template.csv; sums riders per date.
  const [header, ...rows] = parseCSV(String(req.body || ""));
  const idx = (n) => header.indexOf(n);
  const byDate = {};
  rows.forEach((r) => {
    const date = r[idx("date")], day = r[idx("day")];
    const riders = ["riders_swiggy", "riders_zomato", "riders_other"].reduce((s, c) => s + (Number(r[idx(c)]) || 0), 0);
    if (!date) return;
    byDate[date] ??= { date, day, orders: 0 };
    byDate[date].orders += riders;
  });
  state.gateLog = Object.values(byDate).filter((x) => x.orders > 0);
  const sc = scores();
  const fit = fitForecast(state.gateLog.map((g) => ({ score: sc.find((s) => s.day === g.day)?.score ?? 0, orders: g.orders })), state.hostelSize);
  if (fit) state.forecastParams = fit;
  pools.clear();
  save();
  res.json({ gateLog: state.gateLog, forecastParams: state.forecastParams });
});
app.post("/api/research/reset", (req, res) => {
  state.survey = null; state.gateLog = []; state.forecastParams = defaults.forecastParams;
  pools.clear(); save(); res.json({ ok: true });
});

// Swiggy
app.get("/api/deals", wrap(async (req, res) => {
  const opts = { budget: Number(req.query.budget) || 150, diet: req.query.diet || "any" };
  // Prefer the harvested snapshot: real Swiggy data, instant, no rate limits.
  const snap = swiggyData.dealsFromSnapshot(opts);
  const r = snap
    ? { source: swiggy.isLive() ? "swiggy-mcp" : "swiggy-snapshot", snapshotAt: snap.snapshotAt, deals: snap.deals }
    : await swiggy.getDeals(opts);
  if (r.deals?.length && !r.liveError) { lastDeals = r.deals; state.lastDeals = r.deals; save(); }
  res.json(r);
}));
app.post("/api/cart", wrap(async (req, res) => {
  const { restaurant, item, quantity } = req.body;
  res.json(await swiggy.buildCart(restaurant, item, quantity || 1));
}));

// Pool
// Default pool: tonight if it's a pool night, otherwise the next pool night this week.
function defaultPoolDay() {
  const sc = scores();
  const start = DAYS.indexOf(todayKey());
  for (let i = 0; i < 7; i++) {
    const d = DAYS[(start + i) % 7];
    if (sc.find((s) => s.day === d)?.poolOpen) return d;
  }
  return todayKey();
}

app.get("/api/pool", (req, res) => {
  const p = getPool(req.query.day || defaultPoolDay());
  p ? res.json(p) : res.status(404).json({ error: "No menu for that day" });
});
app.post("/api/pool/join", (req, res) => {
  const day = req.body.day || defaultPoolDay();
  getPool(day);
  const p = pools.get(day);
  const order = {
    id: `MBM-${Date.now().toString(36).toUpperCase()}`,
    name: req.body.name || "Student",
    room: req.body.room || "",
    restaurant: req.body.restaurant?.name,
    item: req.body.item?.name,
    toPay: req.body.toPay,
    otp: String(Math.floor(1000 + Math.random() * 9000)),
    bag: p.orders.length + 1,
  };
  p.orders.push(order);
  res.json({ order, pool: getPool(day) });
});

// Dashboard
app.get("/api/dashboard", (req, res) => {
  const sc = scores();
  const tomorrow = DAYS[(DAYS.indexOf(todayKey()) + 1) % 7];
  const t = sc.find((s) => s.day === tomorrow);
  const tomorrowOrders = forecastOrders(t.score, state.hostelSize, state.forecastParams);

  // Proof chart: predicted score vs. observed skip % (survey) and gate orders.
  const proof = DAYS.map((d) => ({
    day: d,
    score: sc.find((s) => s.day === d)?.score ?? null,
    surveySkipPct: state.survey?.skipRateByDay.find((x) => x.day === d)?.pct ?? null,
    gateOrders: state.gateLog.filter((g) => g.day === d).reduce((s, g, _, a) => s + g.orders / a.length, 0) || null,
  }));
  const withSurvey = proof.filter((p) => p.surveySkipPct !== null);
  const withGate = proof.filter((p) => p.gateOrders !== null);

  const poolNight = sc.filter((s) => s.poolOpen).sort((a, b) => b.score - a.score)[0];
  const econOrders = poolNight ? forecastOrders(poolNight.score, state.hostelSize, state.forecastParams) : 60;

  res.json({
    hostel: state.menu.hostel,
    hostelSize: state.hostelSize,
    tomorrow: { day: tomorrow, score: t.score, menu: t.menu, orders: tomorrowOrders, poolOpen: t.poolOpen, dropLabel: "8:30 pm", peakWindow: "8:00–8:45 pm" },
    week: sc.map((s) => ({ day: s.day, score: s.score, orders: forecastOrders(s.score, state.hostelSize, state.forecastParams), poolOpen: s.poolOpen })),
    messReport: {
      fromSurvey: state.survey?.topSkipDishes || null,
      responses: state.survey?.responses || 0,
      fromMenu: sc.slice().sort((a, b) => b.score - a.score).slice(0, 3).map((s) => ({ day: s.day, dish: s.worstDish, score: s.score })),
    },
    proof: {
      rows: proof,
      rSurvey: withSurvey.length >= 3 ? pearson(withSurvey.map((p) => p.score), withSurvey.map((p) => p.surveySkipPct)) : null,
      rGate: withGate.length >= 3 ? pearson(withGate.map((p) => p.score), withGate.map((p) => p.gateOrders)) : null,
      hasData: withSurvey.length > 0 || withGate.length > 0,
    },
    survey: state.survey,
    gateLog: state.gateLog,
    forecastParams: state.forecastParams,
    economics: economics({ orders: econOrders }),
    prep: (() => {
      // Split tomorrow's forecast across the curated pool restaurants (60/40 between their two deals).
      if (!t.poolOpen || !lastDeals.length) return null;
      const byR = {};
      lastDeals.forEach((d) => (byR[d.restaurant.name] ??= []).push(d.item));
      const names = Object.keys(byR);
      const per = Math.round(tomorrowOrders / names.length);
      return {
        readyBy: "8:10 pm", dropLabel: "8:30 pm", source: lastDeals[0]?.restaurant.id?.startsWith("mock_") ? "mock" : "swiggy-mcp",
        restaurants: names.map((n) => ({
          name: n, orders: per,
          items: byR[n].slice(0, 2).map((it, i, a) => ({ name: it.name, qty: a.length === 1 ? per : Math.round(per * (i === 0 ? 0.6 : 0.4)) })),
        })),
      };
    })(),
    ratings: { total: state.ratings.length },
  });
});
app.get("/api/economics", (req, res) => {
  const q = Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, Number(v)]));
  res.json(economics(q));
});

// ---------- Coupons, cart controls ----------
app.get("/api/coupons", wrap(async (req, res) => res.json(await swiggy.getCoupons(String(req.query.restaurantId || "")))));
app.post("/api/swiggy/clear-cart", wrap(async (req, res) => res.json(await swiggy.clearCart())));

// ---------- Next-morning rating → Skip Score learns ----------
const dishKey = (d) => String(d || "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
app.post("/api/rating", (req, res) => {
  const { dish, vote } = req.body;
  if (!dish || !["up", "down"].includes(vote)) return res.status(400).json({ error: "dish and vote (up/down) required" });
  const key = dishKey(dish);
  const before = dishAversion(key, aversionMap());
  state.ratings.push({ dish: key, vote, t: Date.now() });
  save(); // don't reset tonight's pool: ratings shape next week's scores
  const after = dishAversion(key, aversionMap());
  res.json({ dish: key, before: Math.round(before * 100), after: Math.round(after * 100), ...ratingSummary(key) });
});

// ---------- Rider view: the pool as batched trips ----------
const BAGS_PER_TRIP = 6;
const FIRST = ["Aarav", "Diya", "Kabir", "Isha", "Rohan", "Meera", "Arjun", "Sana", "Vivaan", "Tara", "Ishaan", "Riya", "Aditya", "Neha", "Karan", "Pooja"];
function poolBags(day) {
  const p = getPool(day);
  const real = pools.get(day)?.orders || [];
  const menuDeals = lastDeals.length ? lastDeals : [];
  const bags = real.map((o) => ({ bag: o.bag, name: o.name, room: o.room, restaurant: o.restaurant, item: o.item, you: true }));
  // Fill the rest of the pool with simulated hostel-mates, spread over the curated deals.
  for (let i = bags.length; i < p.count; i++) {
    const d = menuDeals[i % Math.max(1, menuDeals.length)];
    bags.push({
      bag: i + 1,
      name: FIRST[i % FIRST.length],
      room: `${p.hostel.slice(-1)}-${100 + ((i * 37) % 300)}`,
      restaurant: d?.restaurant.name || "Rolls Mania",
      item: d?.item.name || "Paneer Tikka Roll",
      simulated: true,
    });
  }
  return { pool: p, bags };
}
app.get("/api/rider", (req, res) => {
  const { pool, bags } = poolBags(req.query.day || defaultPoolDay());
  const byRestaurant = {};
  bags.forEach((b) => (byRestaurant[b.restaurant] ??= []).push(b));
  const trips = [];
  for (const [restaurant, list] of Object.entries(byRestaurant)) {
    for (let i = 0; i < list.length; i += BAGS_PER_TRIP) {
      trips.push({ trip: trips.length + 1, restaurant, bags: list.slice(i, i + BAGS_PER_TRIP).map((b) => ({ ...b, room: b.you ? b.room : b.room.replace(/\d{2}$/, "**") })) });
    }
  }
  // Payout assumptions (editable in Unit economics): ₹60 per single-order trip today; batched trips pay 1.5×.
  res.json({
    pool: { day: pool.day, hostel: pool.hostel, gate: pool.gate, dropLabel: pool.dropLabel, count: pool.count },
    trips,
    payout: { perSingleTrip: 60, perBatchTrip: 90, singleTripMin: 30, batchTripMin: 40 },
    yourTrip: trips.find((t) => t.bags.some((b) => b.you)) || trips[0] || null,
  });
});

// ---------- Swiggy ops: campus-wide view for tomorrow ----------
app.get("/api/ops", (req, res) => {
  const sc = scores();
  const day = req.query.day || DAYS[(DAYS.indexOf(todayKey()) + 1) % 7];
  const s = sc.find((x) => x.day === day);
  const restaurants = Math.max(1, new Set(lastDeals.map((d) => d.restaurant.id)).size || 4);
  const hostels = state.hostels.map((h) => {
    const orders = forecastOrders(s.score, h.size, state.forecastParams);
    const e = economics({ orders, restaurantsInPool: restaurants });
    return { ...h, orders, pool: s.poolOpen, tripsToday: e.tripsToday, tripsPooled: s.poolOpen ? e.tripsPooled : e.tripsToday, saving: s.poolOpen ? e.savingPerNight : 0 };
  });
  const sum = (k) => hostels.reduce((a, h) => a + h[k], 0);
  // A rider can do ~2 batched trips in the 8:00–9:00 pm slot, or ~2 single trips.
  res.json({
    day, score: s.score, menu: s.menu, poolOpen: s.poolOpen, hostels,
    totals: { orders: sum("orders"), tripsToday: sum("tripsToday"), tripsPooled: sum("tripsPooled"), saving: sum("saving"),
      ridersToday: Math.ceil(sum("tripsToday") / 2), ridersPooled: Math.ceil(sum("tripsPooled") / 2) },
    week: sc.map((x) => ({ day: x.day, score: x.score, poolOpen: x.poolOpen, orders: state.hostels.reduce((a, h) => a + forecastOrders(x.score, h.size, state.forecastParams), 0) })),
  });
});
app.post("/api/hostels", (req, res) => {
  if (Array.isArray(req.body)) state.hostels = req.body.filter((h) => h.name).map((h) => ({ name: String(h.name), size: Number(h.size) || 0 }));
  save();
  res.json(state.hostels);
});

// ---------- Demo controls ----------
app.post("/api/demo/reset", (req, res) => { pools.clear(); res.json({ ok: true }); });
app.post("/api/demo/reset-ratings", (req, res) => { state.ratings = []; save(); pools.clear(); res.json({ ok: true }); });

// Swiggy OAuth
app.get("/auth/swiggy/login", wrap(async (req, res) => {
  const r = await swiggy.startLogin();
  if (r.connected) return res.redirect(`${WEB_URL}/?swiggy=connected`);
  if (r.authUrl) return res.redirect(r.authUrl);
  res.status(502).send(`Could not start Swiggy login: ${r.error || "unknown error"}`);
}));
app.get("/auth/swiggy/callback", wrap(async (req, res) => {
  if (!req.query.code) return res.status(400).send(`Swiggy login failed: ${req.query.error || "no code"}`);
  const r = await swiggy.finishLogin(String(req.query.code));
  res.redirect(`${WEB_URL}/?swiggy=${r.connected ? "connected" : "failed"}`);
}));
// Swiggy data sweep (read-only tools) and the "Swiggy data" dashboard
app.get("/api/swiggy/data", (req, res) => res.json(swiggyData.overview()));
app.post("/api/swiggy/harvest", (req, res) => {
  try { res.json(swiggyData.startHarvest(req.body?.which === "all" ? "all" : "home")); }
  catch (e) { res.status(400).json({ error: e.message }); }
});
app.post("/api/swiggy/campuses", (req, res) => res.json(swiggyData.saveCampuses(req.body || [])));

app.post("/api/swiggy/logout", (req, res) => { swiggy.logout(); res.json({ ok: true }); });

app.listen(PORT, async (err) => {
  if (err) {
    console.error(err.code === "EADDRINUSE"
      ? `Port ${PORT} is already in use. Another copy of the app is probably running: close it (Ctrl+C in its terminal) and try again.`
      : `Server failed to start: ${err.message}`);
    process.exit(1);
  }
  console.log(`Mess Bunk Mode server on http://localhost:${PORT}`);
  // Reconnect silently if a Swiggy login was saved earlier.
  if (swiggy.status().hasSavedLogin) {
    const r = await swiggy.connect();
    console.log(r.connected ? "Swiggy MCP: connected (live mode)" : "Swiggy MCP: saved login expired, using mock mode");
  } else {
    console.log("Swiggy MCP: not logged in, using mock mode. Open /auth/swiggy/login to connect.");
  }
});
