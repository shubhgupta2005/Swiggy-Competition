import { useEffect, useState } from "react";
import { api, rupee } from "../api.js";
import { BarChart } from "./Charts.jsx";

const when = (t) => (t ? new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "–");
const short = (s, n = 10) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const val = (v, suffix = "") => (v == null ? "–" : `${v}${suffix}`);

export default function SwiggyData() {
  const [o, setO] = useState(null);
  const [err, setErr] = useState("");
  const [edit, setEdit] = useState(null);
  const load = () => api.swiggyData().then(setO).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const running = o?.job?.running;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(load, 1500);
    return () => clearInterval(t);
  }, [running]);

  const run = (which) => { setErr(""); api.harvest(which).then(load).catch((e) => setErr(e.message)); };
  const saveCampuses = async () => { await api.saveCampuses(edit); setEdit(null); load(); };
  if (!o) return <p className="muted">Loading…</p>;
  const h = o.home, j = o.job;

  return (
    <>
      <div className="card hero">
        <div className="row between">
          <div>
            <h3>What Swiggy MCP shows around {h?.campus?.name || "campus"}</h3>
            <p className="muted tiny">
              {h ? `Last sweep ${when(h.at)} · ${h.restaurants} restaurants · ${h.dishesSeen} dish prices · ${h.menusRead} full menus (${h.menuItems} items)` : "No sweep yet."}
              {" "}Read-only tools: search_restaurants, search_menu, get_restaurant_menu, fetch_food_coupons.
            </p>
          </div>
          <div className="row">
            <button className="btn small" disabled={!o.live || running} onClick={() => run("home")}>Sweep our campus · ~1 min</button>
            <button className="btn small ghost" disabled={!o.live || running} onClick={() => run("all")}>Compare all campuses · ~3 min</button>
          </div>
        </div>
        {!o.live && <p className="warn">{o.demo ? "This online demo has no Swiggy connection. The full app sweeps real Swiggy restaurants, menus, prices and offers around campus." : `Connect Swiggy (top right) to run a sweep. ${h ? "Showing the last sweep, which the pool also uses." : ""}`}</p>}
        {err && <p className="error">{err}</p>}
        {j?.startedAt && (
          <div>
            <div className="meter"><i style={{ width: `${j.total ? Math.min(100, (j.done / j.total) * 100) : 5}%` }} /></div>
            <p className="muted tiny">
              {j.running ? j.step : `${j.step} · ${j.calls} Swiggy calls in ${Math.round(((j.finishedAt || Date.now()) - j.startedAt) / 1000)} s`}
              {j.errors?.length ? ` · ${j.errors.length} calls failed (last: ${j.errors[j.errors.length - 1]})` : ""}
            </p>
          </div>
        )}
        {h && (
          <div className="stats four">
            <div><small>Restaurants delivering now</small><b>{h.open}</b></div>
            <div><small>Rated 4★ or more</small><b>{h.rated4plus}</b></div>
            <div><small>Median rating</small><b>{val(h.medianRating, "★")}</b></div>
            <div><small>Median delivery time</small><b>{val(h.medianEta, " min")}</b></div>
            <div><small>Within 3 km</small><b>{h.within3km}</b></div>
            <div><small>Running an offer</small><b>{h.withOffer}</b></div>
            <div><small>Median dish price</small><b>{h.medianDishPrice ? rupee(h.medianDishPrice) : "–"}</b></div>
            <div><small>Dishes ≤ ₹150</small><b>{val(h.shareUnderBudget, "%")}</b></div>
          </div>
        )}
      </div>

      {h && (
        <>
          <div className="grid2">
            <div className="card">
              <h3>Cuisines on offer</h3>
              <BarChart ariaLabel="Restaurants by cuisine" height={220}
                data={h.cuisines.map((c) => ({ label: short(c.name), value: c.count, highlight: true, tip: `${c.name}: ${c.count} restaurants` }))} />
              <p className="muted tiny">Restaurants open now, by their top 3 listed cuisines.</p>
            </div>
            <div className="card">
              <h3>What dinner costs near campus</h3>
              <table className="data">
                <thead><tr><th>Dish</th><th>Median</th><th>Cheapest</th><th>Restaurants</th></tr></thead>
                <tbody>
                  {h.dishPrices.map((d) => (
                    <tr key={d.dish}><td style={{ textTransform: "capitalize" }}>{d.dish}</td><td>{rupee(d.median)}</td><td>{rupee(d.min)}</td><td>{d.restaurants}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="muted tiny">From search_menu. Compare with the mess: a student skipping dinner pays this plus delivery, so a ₹0 pool fee matters.</p>
            </div>
          </div>

          <div className="card">
            <h3>Who should be in tonight's pool, and why</h3>
            {h.picks.length ? (
              <table className="data">
                <thead><tr><th>Restaurant</th><th>Cuisine</th><th>Why it was picked</th><th>Score</th></tr></thead>
                <tbody>
                  {h.picks.map((p) => (
                    <tr key={p.id}><td><b>{p.name}</b></td><td>{p.cuisines.join(", ")}</td><td>{p.why.join(" · ")}</td><td>{p.score}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="muted">Needs full menus: run "Sweep our campus".</p>}
            <p className="muted tiny">
              Score = rating + speed + distance + meals under ₹150 + how many dinner searches it appears in + active offer. One restaurant per
              cuisine keeps the pool varied, and only 4 restaurants keeps every order batchable. The Hostel pool screen uses these picks.
            </p>
          </div>

          <div className="grid2">
            <div className="card">
              <h3>Top-rated near campus</h3>
              <table className="data">
                <thead><tr><th>Restaurant</th><th>Rating</th><th>ETA</th><th>Km</th></tr></thead>
                <tbody>{h.topRated.map((r) => <tr key={r.id}><td>{r.name}<br /><small className="muted">{r.cuisines.join(", ")}</small></td><td>{val(r.rating, "★")}</td><td>{val(r.etaMin, "m")}</td><td>{val(r.distanceKm)}</td></tr>)}</tbody>
              </table>
            </div>
            <div className="card">
              <h3>Offers at pool candidates</h3>
              {h.coupons.length ? h.coupons.map((c, i) => (
                <div key={i} className="coupon">{c.code && <code>{c.code}</code>} {c.title} <span className="muted">· {c.restaurant}</span></div>
              )) : <p className="muted">No coupons returned in the last sweep.</p>}
              <p className="muted tiny">From fetch_food_coupons. A pilot could add a campus-only pool coupon on top.</p>
            </div>
          </div>
        </>
      )}

      <div className="card">
        <div className="row between">
          <h3>Campus by campus: room to scale</h3>
          {edit ? <button className="link" onClick={saveCampuses}>Save campuses</button> : <button className="link" onClick={() => setEdit(o.campuses)}>Edit campuses</button>}
        </div>
        {edit ? (
          <>
            {edit.map((c, i) => (
              <div key={c.id || i} className="row" style={{ marginBottom: 6 }}>
                <input className="grow" value={c.name} onChange={(e) => setEdit(edit.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                <input style={{ width: 110 }} value={c.lat} onChange={(e) => setEdit(edit.map((x, k) => (k === i ? { ...x, lat: e.target.value } : x)))} />
                <input style={{ width: 110 }} value={c.lng} onChange={(e) => setEdit(edit.map((x, k) => (k === i ? { ...x, lng: e.target.value } : x)))} />
                <label className="tiny"><input type="radio" checked={!!c.home} onChange={() => setEdit(edit.map((x, k) => ({ ...x, home: k === i })))} /> ours</label>
                <button className="link" onClick={() => setEdit(edit.filter((_, k) => k !== i))}>Remove</button>
              </div>
            ))}
            <button className="link" onClick={() => setEdit([...edit, { name: "New campus", lat: "", lng: "" }])}>+ Add campus</button>
            <p className="muted tiny">Name, latitude, longitude (right-click the campus in Google Maps to copy them). "Ours" is swept by your saved Swiggy address.</p>
          </>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Campus</th><th>Restaurants</th><th>Median ★</th><th>Median ETA</th><th>≤ 3 km</th><th>Offers</th><th>Chicken biryani</th><th>Dishes ≤ ₹150</th><th>Swept</th></tr></thead>
              <tbody>
                {o.compare.map((c) => (
                  <tr key={c.id} className={c.home ? "you" : ""}>
                    <td>{c.name}{c.home ? " (ours)" : ""}</td>
                    {c.at ? (
                      <>
                        <td>{c.restaurants}</td><td>{val(c.medianRating)}</td><td>{val(c.medianEta, " min")}</td><td>{c.within3km}</td><td>{c.withOffer}</td>
                        <td>{c.biryani ? rupee(c.biryani) : "–"}</td><td>{val(c.shareUnderBudget, "%")}</td><td className="muted">{when(c.at)}</td>
                      </>
                    ) : <td colSpan={8} className="muted">Not swept yet</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted tiny">Every campus with dense Swiggy supply can run the same pool. These rows are real Swiggy MCP numbers for the "Room to scale" part of the business case.</p>
      </div>
    </>
  );
}
