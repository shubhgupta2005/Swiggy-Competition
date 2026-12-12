import { demoApi } from "./demoApi.js";

// The GitHub Pages build (VITE_DEMO=1) has no server: it runs the same logic in the browser on sample data.
export const DEMO = import.meta.env.VITE_DEMO === "1";

async function req(path, opts = {}) {
  const res = await fetch(path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const serverApi = {
  status: () => req("/api/status"),
  menu: () => req("/api/menu"),
  useSampleMenu: () => req("/api/menu/sample", { method: "POST" }),
  saveMenu: (menu) => req("/api/menu", json(menu)),
  menuEngine: () => req("/api/menu/engine"),
  uploadMenuPhoto: (file) => { const f = new FormData(); f.append("photo", file); return req("/api/menu/photo", { method: "POST", body: f }); },
  scores: () => req("/api/scores"),
  saveSettings: (s) => req("/api/settings", json(s)),
  deals: (budget, diet) => req(`/api/deals?budget=${budget}&diet=${diet}`),
  cart: (restaurant, item) => req("/api/cart", json({ restaurant, item })),
  pool: (day) => req(`/api/pool?day=${day}`),
  joinPool: (body) => req("/api/pool/join", json(body)),
  dashboard: () => req("/api/dashboard"),
  economics: (q) => req(`/api/economics?${new URLSearchParams(q)}`),
  uploadSurvey: (text) => req("/api/survey", { method: "POST", headers: { "Content-Type": "text/csv" }, body: text }),
  uploadGateLog: (text) => req("/api/gatelog", { method: "POST", headers: { "Content-Type": "text/csv" }, body: text }),
  resetResearch: () => req("/api/research/reset", { method: "POST" }),
  logoutSwiggy: () => req("/api/swiggy/logout", { method: "POST" }),
  coupons: (restaurantId) => req(`/api/coupons?restaurantId=${encodeURIComponent(restaurantId)}`),
  clearCart: () => req("/api/swiggy/clear-cart", { method: "POST" }),
  swiggyData: () => req("/api/swiggy/data"),
  harvest: (which) => req("/api/swiggy/harvest", json({ which })),
  saveCampuses: (list) => req("/api/swiggy/campuses", json(list)),
  rate: (dish, vote) => req("/api/rating", json({ dish, vote })),
  rider: () => req("/api/rider"),
  ops: () => req("/api/ops"),
  saveHostels: (h) => req("/api/hostels", json(h)),
  resetDemo: () => req("/api/demo/reset", { method: "POST" }),
  resetRatings: () => req("/api/demo/reset-ratings", { method: "POST" }),
};
export const api = DEMO ? demoApi : serverApi;

// Sequential orange ramp for Skip Score (light → dark = low → high).
const RAMP = ["#fff4e6", "#ffd8a8", "#ffa94d", "#f76707", "#d9480f", "#a52a00"];
export const scoreColor = (s) => RAMP[Math.min(RAMP.length - 1, Math.floor((s / 100) * RAMP.length))];
export const scoreInk = (s) => (s >= 50 ? "#fff" : "#3b2a1a");
export const rupee = (n) => (n == null ? "–" : `₹${Math.round(n).toLocaleString("en-IN")}`);
