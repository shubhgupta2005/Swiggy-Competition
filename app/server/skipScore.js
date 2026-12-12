// Skip Score engine: predicts how likely a hostel is to skip a mess meal (0–100),
// and turns that into an order forecast, pool decisions and unit economics.
import { DISH_AVERSION, SPECIAL_KEYWORDS, STAPLE_KEYWORDS, DAYS } from "./data/seed.js";

export const POOL_THRESHOLD = 70; // score at or above which a hostel pool opens
export const POOL_MIN_ORDERS = 10; // orders needed to unlock free delivery

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();

// Longest keyword match wins, so "dal makhani" beats "dal".
export function dishAversion(dish, aversionMap = DISH_AVERSION) {
  const d = norm(dish);
  let best = null;
  for (const [key, val] of Object.entries(aversionMap)) {
    if (d.includes(key) && (!best || key.length > best.key.length)) best = { key, val };
  }
  return best ? best.val : 0.4; // unknown dish: mildly negative prior
}

// A staple is a dish made only of staple words plus simple modifiers ("Jeera Rice", "Boondi Raita").
const STAPLE_MODIFIERS = ["jeera", "butter", "plain", "steamed", "tawa", "boondi", "onion", "green", "tandoori", "fried", "white", "coconut", "peanut", "loose", "tomato"];
const isStaple = (dish) => {
  const words = norm(dish).split(" ").filter(Boolean);
  return words.some((w) => STAPLE_KEYWORDS.includes(w)) && words.every((w) => STAPLE_KEYWORDS.includes(w) || STAPLE_MODIFIERS.includes(w));
};
const isSpecial = (dish) => SPECIAL_KEYWORDS.some((k) => norm(dish).includes(k));

/**
 * Score one meal.
 * Main dish drives most of it; side dishes add a little; context adjusts.
 * context: { weekend, examEve, rain }
 */
export function scoreMeal(dishes, context = {}, aversionMap = DISH_AVERSION) {
  const deciding = dishes.filter((d) => !isStaple(d));
  const pool = deciding.length ? deciding : dishes;
  const av = pool.map((d) => ({ dish: d, aversion: dishAversion(d, aversionMap) }));
  const max = Math.max(...av.map((a) => a.aversion), 0);
  const mean = av.reduce((s, a) => s + a.aversion, 0) / (av.length || 1);
  const special = dishes.some(isSpecial);

  const parts = [
    { label: "Main dish", value: Math.round(70 * max) },
    { label: "Rest of the meal", value: Math.round(20 * mean) },
  ];
  if (special) parts.push({ label: "Special dish on menu", value: -15 });
  if (context.weekend) parts.push({ label: "Weekend", value: 8 });
  if (context.examEve) parts.push({ label: "Exam eve", value: 6 });
  if (context.rain) parts.push({ label: "Rain", value: 5 });

  const score = Math.max(0, Math.min(100, parts.reduce((s, p) => s + p.value, 0)));
  const worst = av.slice().sort((a, b) => b.aversion - a.aversion)[0];
  return { score, parts, worstDish: worst ? worst.dish : null, dishes: av };
}

/** Score the whole week. contextByDay: { Thu: { examEve: true } } */
export function scoreWeek(menu, { aversionMap = DISH_AVERSION, contextByDay = {}, meal = "dinner" } = {}) {
  return menu.days.map((d) => {
    const m = d.meals.find((x) => x.meal === meal) || d.meals[d.meals.length - 1];
    const ctx = { weekend: d.day === "Sat" || d.day === "Sun", ...(contextByDay[d.day] || {}) };
    const s = m ? scoreMeal(m.dishes, ctx, aversionMap) : { score: 0, parts: [], dishes: [] };
    return { day: d.day, meal: m?.meal, menu: m?.dishes || [], ...s, poolOpen: s.score >= POOL_THRESHOLD };
  });
}

/**
 * Forecast orders from a hostel for a meal.
 * Order rate rises non-linearly with the score; calibrate baseRate/maxRate
 * against your gate log with fitForecast().
 */
export function forecastOrders(score, hostelSize = 400, { baseRate = 0.04, maxRate = 0.3 } = {}) {
  const rate = baseRate + (maxRate - baseRate) * Math.pow(score / 100, 2);
  return Math.round(hostelSize * rate);
}

/** Least-squares fit of observed orders against (score/100)^2 → { baseRate, maxRate }. */
export function fitForecast(points, hostelSize = 400) {
  // points: [{ score, orders }]
  const xs = points.map((p) => Math.pow(p.score / 100, 2));
  const ys = points.map((p) => p.orders / hostelSize);
  const n = xs.length;
  if (n < 2) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  const sxy = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
  const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  if (!sxx) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  return { baseRate: Math.max(0, intercept), maxRate: Math.max(0, intercept + slope) };
}

/** Pearson correlation, used for the proof chart ("does the score predict skips?"). */
export function pearson(a, b) {
  const n = Math.min(a.length, b.length);
  if (n < 3) return null;
  const ma = a.slice(0, n).reduce((s, x) => s + x, 0) / n;
  const mb = b.slice(0, n).reduce((s, x) => s + x, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : null;
}

/**
 * Unit economics for one hostel on one pool night.
 * costPerTrip: last-mile cost of one rider trip (Redseer: ~₹60–65 on a ₹200 order).
 * bagsPerTrip: how many orders one rider carries in a batch.
 */
export function economics({ orders = 60, costPerTrip = 60, bagsPerTrip = 6, studentFeeToday = 30, poolFee = 0, restaurantsInPool = 4 } = {}) {
  const tripsToday = orders;
  // Orders are split across the curated restaurants; each restaurant's orders are batched.
  const perRestaurant = Math.ceil(orders / restaurantsInPool);
  const tripsPooled = restaurantsInPool * Math.ceil(perRestaurant / bagsPerTrip);
  const costToday = tripsToday * costPerTrip;
  // Batched trips pay riders 1.5x per trip: they earn more per trip, Swiggy still saves.
  const costPooled = tripsPooled * costPerTrip * 1.5;
  return {
    orders,
    tripsToday,
    tripsPooled,
    costPerOrderToday: Math.round(costToday / orders),
    costPerOrderPooled: Math.round(costPooled / orders),
    savingPerOrder: Math.round((costToday - costPooled) / orders),
    studentSavingPerOrder: studentFeeToday - poolFee,
    savingPerNight: Math.round(costToday - costPooled),
  };
}

// ---------- Survey import (Google Forms CSV) ----------

export function parseCSV(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const splitDishes = (s) => String(s || "").split(/,|\/|;|&|\band\b|\n/i).map(norm).filter(Boolean);

/**
 * Analyse survey responses. Finds columns by keywords in the question text,
 * so it works with the v2 survey export without configuration.
 */
export function analyseSurvey(csvText) {
  const [header, ...rows] = parseCSV(csvText);
  const col = (re) => header.findIndex((h) => re.test(h.toLowerCase()));
  const cDays = col(/which dinners did you skip/);
  const cSkipDish = col(/make you skip/);
  const cLoveDish = col(/never skip/);
  const cHostel = col(/which hostel/);
  const cJoin = col(/join a group order/);
  const cTime = col(/what time/);
  const cFixed = col(/fixed drop time/);
  const n = rows.length;

  const skipByDay = Object.fromEntries(DAYS.map((d) => [d, 0]));
  const skipCount = {}, loveCount = {};
  const tally = (c) => {
    const t = {};
    if (c < 0) return t;
    rows.forEach((r) => { const v = (r[c] || "").trim(); if (v) t[v] = (t[v] || 0) + 1; });
    return t;
  };

  rows.forEach((r) => {
    if (cDays >= 0) DAYS.forEach((d) => { if ((r[cDays] || "").includes(d)) skipByDay[d]++; });
    if (cSkipDish >= 0) splitDishes(r[cSkipDish]).forEach((d) => (skipCount[d] = (skipCount[d] || 0) + 1));
    if (cLoveDish >= 0) splitDishes(r[cLoveDish]).forEach((d) => (loveCount[d] = (loveCount[d] || 0) + 1));
  });

  // Aversion = skip mentions / (skip + love mentions + 2), smoothed toward 0.5.
  // Only dishes mentioned by >= 5 people override the seed values.
  const aversion = {};
  new Set([...Object.keys(skipCount), ...Object.keys(loveCount)]).forEach((d) => {
    const s = skipCount[d] || 0, l = loveCount[d] || 0;
    if (s + l >= 5) aversion[d] = +((s + 1) / (s + l + 2)).toFixed(2);
  });

  const topSkipDishes = Object.entries(skipCount).sort((a, b) => b[1] - a[1]).slice(0, 10)
    .map(([dish, count]) => ({ dish, count, pct: Math.round((100 * count) / n) }));

  return {
    responses: n,
    skipRateByDay: DAYS.map((d) => ({ day: d, pct: n ? Math.round((100 * skipByDay[d]) / n) : 0 })),
    topSkipDishes,
    aversion,
    byHostel: tally(cHostel),
    joinGroupOrder: tally(cJoin),
    orderTime: tally(cTime),
    fixedDropTime: tally(cFixed),
  };
}
