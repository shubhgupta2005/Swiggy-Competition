import { useEffect, useState } from "react";
import { api, rupee } from "../api.js";
import Stage, { foodEmoji } from "./Stage.jsx";

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function PoolScreen({ day, live, onPick }) {
  const [pool, setPool] = useState(null);
  const [deals, setDeals] = useState(null);
  const [budget, setBudget] = useState(150);
  const [diet, setDiet] = useState("any");
  const [err, setErr] = useState("");

  useEffect(() => {
    const tick = () => api.pool(day || "").then(setPool).catch((e) => setErr(e.message));
    tick();
    const t = setInterval(tick, 2000);
    return () => clearInterval(t);
  }, [day]);

  useEffect(() => {
    setDeals(null); setErr("");
    api.deals(budget, diet).then(setDeals).catch((e) => setErr(e.message));
  }, [budget, diet]);

  if (!pool) return <p className="muted">Loading pool…</p>;
  const pct = Math.min(100, (pool.count / pool.minOrders) * 100);

  return (
    <Stage
      kicker="Step 3 · Student · 5:30 pm"
      title={`${pool.worstDish} tonight? Bunk the mess together.`}
      points={[
        `Skip Score ${pool.score} predicted this night a day early, so the pool opens before students start ordering one by one.`,
        "Only 4 nearby restaurants, with meals under budget, so every order can ride in a shared batch.",
        `Free delivery unlocks at ${pool.minOrders} orders. One drop at ${pool.gate}, ${pool.dropLabel}.`,
      ]}
      tools={["search_restaurants", "get_restaurant_menu"]}
    >
        <div className="notif">
          <span className="app-ico">MB</span>
          <span className="notif-body">
            <b>Mess Bunk Mode · now</b>
            <span>{pool.day} dinner: {pool.worstDish}. Skip Score {pool.score}. {pool.open ? `The ${pool.hostel} pool is open.` : "No pool needed tonight."}</span>
          </span>
        </div>

        <div className="pool-head">
          <h2>{pool.hostel} pool · {pool.day}</h2>
          <p className="muted">Drop at {pool.gate}, {pool.dropLabel} · order by {pool.cutoffLabel}</p>
          <div className="meter" role="progressbar" aria-valuenow={pool.count} aria-valuemin="0" aria-valuemax={pool.minOrders}>
            <i style={{ width: `${pct}%` }} />
          </div>
          <div className="row between">
            <span><b>{pool.count}</b> in · {pool.unlocked ? "✅ Free delivery unlocked" : `${pool.minOrders - pool.count} more for free delivery`}</span>
            <span className="countdown">⏱ {fmt(pool.secondsLeft)}</span>
          </div>
          {!pool.open && <p className="warn">Skip Score is below 70 tonight; this pool is a demo.</p>}
        </div>

        <div className="filters">
          <div className="seg">
            {[100, 150, 200].map((b) => <button key={b} className={budget === b ? "on" : ""} onClick={() => setBudget(b)}>Under ₹{b}</button>)}
          </div>
          <div className="seg">
            {[["any", "All"], ["veg", "Veg"], ["nonveg", "Non-veg"]].map(([k, l]) => <button key={k} className={diet === k ? "on" : ""} onClick={() => setDiet(k)}>{l}</button>)}
          </div>
        </div>

        <div className="row between deals-head">
          <h3>Tonight's pool deals</h3>
          <span className={`badge ${deals?.source === "swiggy-mcp" ? "live" : deals?.source === "swiggy-snapshot" ? "snap" : "mock"}`}>
            {deals?.source === "swiggy-mcp" ? "Live from Swiggy MCP"
              : deals?.source === "swiggy-snapshot" ? `Swiggy MCP data · ${new Date(deals.snapshotAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`
              : "Mock data"}
          </span>
        </div>
        {err && <p className="error">{err}</p>}
        {deals?.stale && <p className="muted tiny">Showing the last live Swiggy results (Swiggy is busy right now).</p>}
        {deals?.liveError && <p className="warn">Live Swiggy data unavailable ({deals.liveError}). Showing mock data.</p>}
        {!deals && !err && <p className="muted">Finding deals near campus… (the first live load reads several real menus and can take ~30 s)</p>}
        {deals?.deals.length === 0 && <p className="muted">No deals under ₹{budget}. Try a higher budget.</p>}
        <ul className="deals">
          {deals?.deals.map(({ restaurant, item }) => (
            <li key={restaurant.id + item.id}>
              <button onClick={() => onPick({ restaurant, item }, pool.day)}>
                <span className={`food ${item.isVeg ? "v" : "nv"}`} aria-hidden="true">
                  {foodEmoji(item.name)}
                  <span className={`veg ${item.isVeg ? "v" : "nv"}`} />
                </span>
                <span className="grow">
                  {item.isBestseller && <span className="tag">★ Bestseller</span>}
                  <b>{item.name}</b>
                  <small>
                    {restaurant.rating != null && <span className="star">{restaurant.rating} ★</span>}
                    <span className="eta">{restaurant.etaMin ?? "–"} min ·</span>
                    <span className="rest">{restaurant.name}</span>
                  </small>
                </span>
                <span className="price">{rupee(item.price)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="muted tiny">Only {deals ? new Set(deals.deals.map((d) => d.restaurant.id)).size : "a few"} restaurants per pool, so every order can be batched.</p>
        {!live && deals?.source !== "swiggy-snapshot" && <p className="muted tiny">Connect Swiggy (top right) to load real restaurants near campus.</p>}
        {deals?.snapshotAt && <p className="muted tiny">Restaurants picked from the last Swiggy sweep by rating, speed, distance and meals under budget (Dashboards › Swiggy data).</p>}
    </Stage>
  );
}
