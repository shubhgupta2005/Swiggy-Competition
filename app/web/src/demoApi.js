// Browser-only version of the server API, for the static GitHub Pages demo (VITE_DEMO=1).
// It reuses the server's own scoring code, seed menu and sample restaurants, keeps state in
// localStorage, and never talks to Swiggy: every restaurant, cart and coupon is sample data.
import { SAMPLE_MENU, DISH_AVERSION, DAYS } from "../../server/data/seed.js";
import { MOCK_RESTAURANTS, MOCK_MENUS } from "../../server/data/mockRestaurants.js";
import { scoreWeek, dishAversion, forecastOrders, fitForecast, pearson, economics, analyseSurvey, parseCSV, POOL_MIN_ORDERS } from "../../server/skipScore.js";

const KEY = "mbm-demo-state-v1";
const defaults = () => ({
  menu: SAMPLE_MENU,
  hostelSize: 400,
  contextByDay: {},
  survey: null,
  gateLog: [],
  ratings: [],
  hostels: [{ name: "Hostel A", size: 450 }, { name: "Hostel B", size: 380 }, { name: "Hostel C", size: 400 }, { name: "Hostel D", size: 520 }],
  forecastParams: { baseRate: 0.04, maxRate: 0.3 },
});
let state = defaults();
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { /* first visit */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ } };
const ok = (v) => Promise.resolve(structuredClone(v));
const fail = (msg) => Promise.reject(new Error(msg));

// ---------- Scores (same rules as server/index.js) ----------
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
const dishKey = (d) => String(d || "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
const ratingSummary = (dish) => {
  const rs = state.ratings.filter((r) => r.dish === dish);
  return { up: rs.filter((r) => r.vote === "up").length, down: rs.filter((r) => r.vote === "down").length };
};
const scores = () => scoreWeek(state.menu, { aversionMap: aversionMap(), contextByDay: state.contextByDay });
const todayKey = () => DAYS[(new Date().getDay() + 6) % 7];
const tomorrowKey = () => DAYS[(DAYS.indexOf(todayKey()) + 1) % 7];

// ---------- Sample restaurants: the same curation rule as server/swiggy.js ----------
const NOT_A_MEAL = /chocolate|cake|roti|naan|kulcha|beverage|drink|mojito|mocktail|cooler|soda|tea|coffee|sprite|coke|pepsi|thums|fanta|water|juice|lassi|shake|dessert|sweet|ice ?cream|brownie|add.?on|extra|dip|sauce|chutney|raita|salad|papad|boiled egg|side/i;
const MEAL_WORDS = /roll|wrap|biryani|kuska|pulao|rice|thali|meal|combo|bowl|noodle|paratha|dosa|burger|pizza|curry|masala|shawarma|momo|sandwich/i;
const mealRank = (i) => (MEAL_WORDS.test(i.name) ? 2 : MEAL_WORDS.test(i.category || "") ? 1 : 0) + (i.isBestseller ? 1 : 0);
const isMeal = (i) => i.simple !== false && i.price >= 70 && !NOT_A_MEAL.test(`${i.name} ${i.category || ""}`);
function findDeals({ budget = 150, diet = "any" }) {
  const deals = [];
  for (const r of MOCK_RESTAURANTS.filter((x) => x.open)) {
    if (new Set(deals.map((d) => d.restaurant.id)).size >= 4) break;
    const picks = (MOCK_MENUS[r.id] || [])
      .filter((i) => i.price <= budget && (diet === "any" || (diet === "veg" ? i.isVeg : !i.isVeg)))
      .filter(isMeal)
      .sort((a, b) => (mealRank(b) - mealRank(a)) || (b.price - a.price))
      .slice(0, 2);
    picks.forEach((i) => deals.push({ restaurant: r, item: i }));
  }
  return deals;
}
let lastDeals = findDeals({ budget: 150, diet: "any" });

// ---------- Pool simulation ----------
const pools = new Map();
function batchedTrips(count) {
  const n = Math.max(1, new Set(lastDeals.map((d) => d.restaurant.id)).size || 4);
  const used = Math.min(n, count);
  return used ? used * Math.ceil(Math.ceil(count / used) / 6) : 0;
}
function getPool(day) {
  const s = scores().find((x) => x.day === day);
  if (!s) return null;
  if (!pools.has(day)) {
    pools.set(day, {
      day, hostel: state.menu.hostel || "Hostel C", createdAt: Date.now(), cutoffAt: Date.now() + 15 * 60_000,
      cutoffLabel: "7:45 pm", dropLabel: "8:30 pm", gate: "Gate 2", seed: 6,
      target: forecastOrders(s.score, state.hostelSize, state.forecastParams), orders: [],
    });
  }
  const p = pools.get(day);
  const simulated = Math.min(p.target, p.seed + Math.floor((Date.now() - p.createdAt) / 3000));
  const count = simulated + p.orders.length;
  const { orders: _orders, ...pub } = p;
  return {
    ...pub, score: s.score, menu: s.menu, worstDish: s.worstDish, open: s.poolOpen, count,
    minOrders: POOL_MIN_ORDERS, unlocked: count >= POOL_MIN_ORDERS,
    secondsLeft: Math.max(0, Math.round((p.cutoffAt - Date.now()) / 1000)), trips: batchedTrips(count),
  };
}
function defaultPoolDay() {
  const sc = scores();
  const start = DAYS.indexOf(todayKey());
  for (let i = 0; i < 7; i++) {
    const d = DAYS[(start + i) % 7];
    if (sc.find((s) => s.day === d)?.poolOpen) return d;
  }
  return todayKey();
}

const FIRST = ["Aarav", "Diya", "Kabir", "Isha", "Rohan", "Meera", "Arjun", "Sana", "Vivaan", "Tara", "Ishaan", "Riya", "Aditya", "Neha", "Karan", "Pooja"];
function rider(day) {
  const pool = getPool(day);
  const real = pools.get(day)?.orders || [];
  const bags = real.map((o) => ({ bag: o.bag, name: o.name, room: o.room, restaurant: o.restaurant, item: o.item, you: true }));
  for (let i = bags.length; i < pool.count; i++) {
    const d = lastDeals[i % Math.max(1, lastDeals.length)];
    bags.push({ bag: i + 1, name: FIRST[i % FIRST.length], room: `${pool.hostel.slice(-1)}-${100 + ((i * 37) % 300)}`,
      restaurant: d?.restaurant.name || "Rolls Mania", item: d?.item.name || "Paneer Tikka Roll", simulated: true });
  }
  const byRestaurant = {};
  bags.forEach((b) => (byRestaurant[b.restaurant] ??= []).push(b));
  const trips = [];
  for (const [restaurant, list] of Object.entries(byRestaurant)) {
    for (let i = 0; i < list.length; i += 6) {
      trips.push({ trip: trips.length + 1, restaurant, bags: list.slice(i, i + 6).map((b) => ({ ...b, room: b.you ? b.room : b.room.replace(/\d{2}$/, "**") })) });
    }
  }
  return {
    pool: { day: pool.day, hostel: pool.hostel, gate: pool.gate, dropLabel: pool.dropLabel, count: pool.count },
    trips, payout: { perSingleTrip: 60, perBatchTrip: 90, singleTripMin: 30, batchTripMin: 40 },
    yourTrip: trips.find((t) => t.bags.some((b) => b.you)) || trips[0] || null,
  };
}

function dashboard() {
  const sc = scores();
  const tomorrow = tomorrowKey();
  const t = sc.find((s) => s.day === tomorrow);
  const tomorrowOrders = forecastOrders(t.score, state.hostelSize, state.forecastParams);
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
  const byR = {};
  lastDeals.forEach((d) => (byR[d.restaurant.name] ??= []).push(d.item));
  const names = Object.keys(byR);
  const per = Math.round(tomorrowOrders / Math.max(1, names.length));
  return {
    hostel: state.menu.hostel, hostelSize: state.hostelSize,
    tomorrow: { day: tomorrow, score: t.score, menu: t.menu, orders: tomorrowOrders, poolOpen: t.poolOpen, dropLabel: "8:30 pm", peakWindow: "8:00–8:45 pm" },
    week: sc.map((s) => ({ day: s.day, score: s.score, orders: forecastOrders(s.score, state.hostelSize, state.forecastParams), poolOpen: s.poolOpen })),
    messReport: {
      fromSurvey: state.survey?.topSkipDishes || null, responses: state.survey?.responses || 0,
      fromMenu: sc.slice().sort((a, b) => b.score - a.score).slice(0, 3).map((s) => ({ day: s.day, dish: s.worstDish, score: s.score })),
    },
    proof: {
      rows: proof,
      rSurvey: withSurvey.length >= 3 ? pearson(withSurvey.map((p) => p.score), withSurvey.map((p) => p.surveySkipPct)) : null,
      rGate: withGate.length >= 3 ? pearson(withGate.map((p) => p.score), withGate.map((p) => p.gateOrders)) : null,
      hasData: withSurvey.length > 0 || withGate.length > 0,
    },
    survey: state.survey, gateLog: state.gateLog, forecastParams: state.forecastParams,
    economics: economics({ orders: econOrders }),
    prep: t.poolOpen && names.length ? {
      readyBy: "8:10 pm", dropLabel: "8:30 pm", source: "mock",
      restaurants: names.map((n) => ({ name: n, orders: per,
        items: byR[n].slice(0, 2).map((it, i, a) => ({ name: it.name, qty: a.length === 1 ? per : Math.round(per * (i === 0 ? 0.6 : 0.4)) })) })),
    } : null,
    ratings: { total: state.ratings.length },
  };
}

function ops() {
  const sc = scores();
  const day = tomorrowKey();
  const s = sc.find((x) => x.day === day);
  const restaurants = Math.max(1, new Set(lastDeals.map((d) => d.restaurant.id)).size || 4);
  const hostels = state.hostels.map((h) => {
    const orders = forecastOrders(s.score, h.size, state.forecastParams);
    const e = economics({ orders, restaurantsInPool: restaurants });
    return { ...h, orders, pool: s.poolOpen, tripsToday: e.tripsToday, tripsPooled: s.poolOpen ? e.tripsPooled : e.tripsToday, saving: s.poolOpen ? e.savingPerNight : 0 };
  });
  const sum = (k) => hostels.reduce((a, h) => a + h[k], 0);
  return {
    day, score: s.score, menu: s.menu, poolOpen: s.poolOpen, hostels,
    totals: { orders: sum("orders"), tripsToday: sum("tripsToday"), tripsPooled: sum("tripsPooled"), saving: sum("saving"),
      ridersToday: Math.ceil(sum("tripsToday") / 2), ridersPooled: Math.ceil(sum("tripsPooled") / 2) },
    week: sc.map((x) => ({ day: x.day, score: x.score, poolOpen: x.poolOpen, orders: state.hostels.reduce((a, h) => a + forecastOrders(x.score, h.size, state.forecastParams), 0) })),
  };
}

function gateLog(text) {
  const [header, ...rows] = parseCSV(String(text || ""));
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
  pools.clear(); save();
  return { gateLog: state.gateLog, forecastParams: state.forecastParams };
}

export const demoApi = {
  status: () => ok({ swiggy: { mode: "demo", connected: false, demo: true }, today: todayKey() }),
  menu: () => ok(state.menu),
  useSampleMenu: () => { state.menu = SAMPLE_MENU; pools.clear(); save(); return ok(state.menu); },
  saveMenu: (menu) => { state.menu = menu; pools.clear(); save(); return ok(state.menu); },
  menuEngine: () => ok({ engine: "demo", model: "", ready: false, hint: "Photo reading runs only in the full app on a laptop." }),
  uploadMenuPhoto: () => fail("Photo reading needs the full app running on a laptop. Type the menu instead."),
  scores: () => ok({
    hostelSize: state.hostelSize, contextByDay: state.contextByDay,
    days: scores().map((s) => ({ ...s, forecast: forecastOrders(s.score, state.hostelSize, state.forecastParams), ratings: ratingSummary(dishKey(s.worstDish)) })),
  }),
  saveSettings: ({ hostelSize, contextByDay }) => {
    if (hostelSize) state.hostelSize = Number(hostelSize);
    if (contextByDay) state.contextByDay = contextByDay;
    pools.clear(); save(); return ok({ ok: true });
  },
  deals: (budget, diet) => { const deals = findDeals({ budget: Number(budget) || 150, diet }); if (deals.length) lastDeals = deals; return ok({ source: "mock", deals }); },
  cart: (restaurant, item) => {
    const itemTotal = item.price, taxes = Math.round(itemTotal * 0.05) + 18;
    return ok({ source: "mock", pricing: { item_total: itemTotal, delivery_charge: 35, taxes_and_charges: taxes, to_pay: itemTotal + 35 + taxes } });
  },
  pool: (day) => { const p = getPool(day || defaultPoolDay()); return p ? ok(p) : fail("No menu for that day"); },
  joinPool: (body) => {
    const day = body.day || defaultPoolDay();
    getPool(day);
    const p = pools.get(day);
    const order = { id: `MBM-${Date.now().toString(36).toUpperCase()}`, name: body.name || "Student", room: body.room || "",
      restaurant: body.restaurant?.name, item: body.item?.name, toPay: body.toPay, otp: String(Math.floor(1000 + Math.random() * 9000)), bag: p.orders.length + 1 };
    p.orders.push(order);
    return ok({ order, pool: getPool(day) });
  },
  dashboard: () => ok(dashboard()),
  economics: (q) => ok(economics(Object.fromEntries(Object.entries(q).map(([k, v]) => [k, Number(v)])))),
  uploadSurvey: (text) => {
    const analysis = analyseSurvey(String(text || ""));
    if (!analysis.responses) return fail("No responses found in CSV");
    state.survey = analysis; pools.clear(); save(); return ok(analysis);
  },
  uploadGateLog: (text) => ok(gateLog(text)),
  resetResearch: () => { state.survey = null; state.gateLog = []; state.forecastParams = defaults().forecastParams; pools.clear(); save(); return ok({ ok: true }); },
  logoutSwiggy: () => ok({ ok: true }),
  coupons: () => ok({ source: "mock", coupons: [{ code: "CAMPUS50", title: "50% off up to ₹100", description: "Sample coupon" }] }),
  clearCart: () => ok({ source: "mock", cleared: true }),
  swiggyData: () => ok({ live: false, demo: true, job: null, campuses: [], home: null, compare: [] }),
  harvest: () => fail("The Swiggy data sweep needs the full app with a Swiggy login."),
  saveCampuses: (list) => ok(list),
  rate: (dish, vote) => {
    const key = dishKey(dish);
    const before = dishAversion(key, aversionMap());
    state.ratings.push({ dish: key, vote, t: Date.now() }); save();
    const after = dishAversion(key, aversionMap());
    return ok({ dish: key, before: Math.round(before * 100), after: Math.round(after * 100), ...ratingSummary(key) });
  },
  rider: () => ok(rider(defaultPoolDay())),
  ops: () => ok(ops()),
  saveHostels: (h) => {
    if (Array.isArray(h)) state.hostels = h.filter((x) => x.name).map((x) => ({ name: String(x.name), size: Number(x.size) || 0 }));
    save(); return ok(state.hostels);
  },
  resetDemo: () => { pools.clear(); return ok({ ok: true }); },
  resetRatings: () => { state.ratings = []; save(); pools.clear(); return ok({ ok: true }); },
};
