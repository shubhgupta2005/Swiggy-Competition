import { useEffect, useState } from "react";
import { api, rupee } from "../api.js";
import { BarChart, CompareChart, ORANGE, BLUE } from "./Charts.jsx";
import SwiggyData from "./SwiggyData.jsx";
import { Glow, ScreenHeader, Source } from "../ui.jsx";

// Ordered as the pitch tells it: who benefits first, then the money, then the evidence.
const TABS = [
  { id: "money", label: "Unit economics", who: "Swiggy", desc: "What one pool night saves per order, for Swiggy and for the student. Edit the assumptions to match your data." },
  { id: "restaurant", label: "Restaurant forecast", who: "Restaurants", desc: "Partner restaurants get tomorrow's expected orders and prep tickets a day ahead, so they cook to the drop slot." },
  { id: "ops", label: "Rider planning", who: "Swiggy ops", desc: "Across all hostels: how many riders campus needs in the 8–9 pm slot, with and without pooling." },
  { id: "mess", label: "Mess report", who: "Mess committee", desc: "Anonymous, dish-level feedback: which dishes push students to skip dinner." },
  { id: "proof", label: "Does it predict?", who: "Evidence", desc: "Our campus research (survey + gate counts) against the Skip Score. Only real data is shown here." },
  { id: "swiggy", label: "Swiggy market data", who: "Evidence", desc: "What Swiggy MCP shows around campus: restaurants, prices, offers, and which ones the pool picks." },
];

export default function Dashboard() {
  const [tab, setTab] = useState(() => new URLSearchParams(location.search).get("tab") || "money");
  const [d, setD] = useState(null);
  const load = () => api.dashboard().then(setD);
  useEffect(() => { load(); }, []);
  if (!d) return <p className="muted">Loading…</p>;

  const cur = TABS.find((t) => t.id === tab) || TABS[0];

  return (
    <section>
      <ScreenHeader step={7} who="business" when="Every day"
        title="The impact: who gets what"
        lead="The same Skip Score that alerts students also drives forecasts for restaurants, rider planning for Swiggy and feedback for the mess. Pick a view below." />
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={cur.id === t.id} className={cur.id === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
            <small>{t.who}</small>{t.label}
          </button>
        ))}
      </div>
      <p className="tab-desc">{cur.desc}</p>
      {cur.id === "restaurant" && <Restaurant d={d} />}
      {cur.id === "swiggy" && <SwiggyData />}
      {cur.id === "ops" && <Ops />}
      {cur.id === "mess" && <Mess d={d} />}
      {cur.id === "proof" && <Proof d={d} reload={load} />}
      {cur.id === "money" && <Money d={d} />}
    </section>
  );
}

function Restaurant({ d }) {
  const t = d.tomorrow;
  return (
    <>
    <div className="grid2">
      <div className="card hero">
        <small>Tomorrow ({t.day}) · campus forecast for partner restaurants</small>
        <p className="big">≈{t.orders} orders</p>
        <p>from {d.hostel} at <b>{t.dropLabel}</b> {t.poolOpen ? "· pool night (batched)" : "· normal night"}</p>
        <p className="muted">Mess dinner: {t.menu.join(", ")} · Skip Score {t.score}</p>
        <p className="tip-box">Offer a ₹129–149 campus combo to be featured in tomorrow's pool, and prep the batch for {t.dropLabel}.</p>
      </div>
      <div className="card">
        <h3>Expected orders by night · {d.hostel}</h3>
        <BarChart
          ariaLabel="Expected orders by night"
          data={d.week.map((w) => ({ label: w.day, value: w.orders, highlight: w.poolOpen, tip: `${w.day}: ~${w.orders} orders · Skip Score ${w.score}${w.poolOpen ? " · pool night" : ""}` }))}
        />
        <p className="muted tiny">Dark bars are pool nights (Skip Score 70+). Forecast = hostel size × order rate at that score{d.gateLog.length ? ", calibrated on your gate log" : ""}.</p>
      </div>
    </div>
    {d.prep ? (
      <div className="card">
        <div className="row between">
          <h3>Prep tickets for tomorrow's pool ({t.day}, {d.prep.dropLabel} drop)</h3>
          <Source kind={d.prep.source === "swiggy-mcp" ? "live" : "sample"}>{d.prep.source === "swiggy-mcp" ? "Restaurants from Swiggy" : "Sample restaurants"}</Source>
        </div>
        <div className="tickets">
          {d.prep.restaurants.map((r) => (
            <div key={r.name} className="ticket">
              <small>Sent the day before</small>
              <b>{r.name}</b>
              <ul className="plain">{r.items.map((i) => <li key={i.name}><b>{i.qty}×</b> {i.name}</li>)}</ul>
              <small>≈{r.orders} orders · bags labelled · ready by {d.prep.readyBy}</small>
            </div>
          ))}
        </div>
        <p className="muted tiny">Quantities split the forecast evenly across the pool restaurants (60/40 between each one's two deals). A pilot would use real pool sales.</p>
      </div>
    ) : (
      <p className="muted tiny">Open the hostel pool once so the restaurants for tomorrow's prep tickets are known{t.poolOpen ? "" : " (tomorrow isn't a pool night)"}.</p>
    )}
    </>
  );
}

function Ops() {
  const [o, setO] = useState(null);
  const [edit, setEdit] = useState(null);
  const load = () => api.ops().then(setO);
  useEffect(() => { load(); }, []);
  if (!o) return <p className="muted">Loading…</p>;
  const t = o.totals;
  const saveHostels = async () => { await api.saveHostels(edit); setEdit(null); load(); };

  return (
    <>
      <div className="card hero">
        <small>Tomorrow ({o.day}) · whole campus · mess dinner: {o.menu.join(", ")} · Skip Score {o.score}</small>
        <div className="stats">
          <div><small>Orders expected, 8–9 pm</small><b>≈{t.orders}</b></div>
          <div><small>Rider trips</small><b>{t.tripsToday} → {t.tripsPooled}</b></div>
          <div><small>Riders needed in the slot</small><b>{t.ridersToday} → {t.ridersPooled}</b></div>
          <div><small>Delivery cost saved</small><b>{rupee(t.saving)}</b></div>
        </div>
        <p className="tip-box">{o.poolOpen
          ? `Pool night: plan ${t.ridersPooled} riders for campus at 8:00–9:00 pm, not ${t.ridersToday}. Known a day ahead, from the mess menu.`
          : "Normal night: no pool, students order as usual."}</p>
      </div>
      <div className="grid2">
        <div className="card">
          <div className="row between">
            <h3>By hostel</h3>
            {edit ? <button className="link" onClick={saveHostels}>Save</button> : <button className="link" onClick={() => setEdit(o.hostels.map(({ name, size }) => ({ name, size })))}>Edit hostels</button>}
          </div>
          {edit ? (
            <>
              {edit.map((h, i) => (
                <div key={i} className="field-row">
                  <input value={h.name} onChange={(e) => setEdit(edit.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  <input type="number" value={h.size} onChange={(e) => setEdit(edit.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} />
                </div>
              ))}
              <button className="link" onClick={() => setEdit([...edit, { name: `Hostel ${String.fromCharCode(65 + edit.length)}`, size: 400 }])}>+ Add hostel</button>
            </>
          ) : (
            <table className="data">
              <thead><tr><th>Hostel</th><th>Students</th><th>Orders</th><th>Trips</th><th>Saved</th></tr></thead>
              <tbody>{o.hostels.map((h) => <tr key={h.name}><td>{h.name}</td><td>{h.size}</td><td>{h.orders}</td><td>{h.tripsToday} → {h.tripsPooled}</td><td>{rupee(h.saving)}</td></tr>)}</tbody>
            </table>
          )}
          <p className="muted tiny">Assumes all hostels share the same mess menu. Riders: ~2 trips each in the 8–9 pm slot.</p>
        </div>
        <div className="card">
          <h3>Campus orders by night</h3>
          <BarChart ariaLabel="Campus orders by night"
            data={o.week.map((w) => ({ label: w.day, value: w.orders, highlight: w.poolOpen, tip: `${w.day}: ~${w.orders} campus orders · Skip Score ${w.score}${w.poolOpen ? " · pool night" : ""}` }))} />
          <p className="muted tiny">Dark bars are pool nights. Swiggy can plan rider supply for these a week ahead.</p>
        </div>
      </div>
    </>
  );
}

function Mess({ d }) {
  const s = d.messReport.fromSurvey;
  return (
    <div className="grid2">
      <div className="card">
        <h3>Dishes that make students skip</h3>
        {s ? (
          <>
            <p className="muted">From {d.messReport.responses} anonymous survey responses</p>
            <BarChart ariaLabel="Share of students who skip for each dish" unit="%"
              data={s.slice(0, 7).map((x, i) => ({ label: x.dish.slice(0, 10), value: x.pct, highlight: i < 3, tip: `${x.dish}: ${x.pct}% of students (${x.count})` }))} />
          </>
        ) : (
          <p className="muted">Import your survey CSV in the "Proof" tab to see real dish-level data here.</p>
        )}
      </div>
      <div className="card">
        <h3>This week's riskiest dinners</h3>
        <ol className="plain">
          {d.messReport.fromMenu.map((m) => <li key={m.day}><b>{m.day}</b>: {m.dish} <span className="muted">(Skip Score {m.score})</span></li>)}
        </ol>
        <p className="tip-box">For the mess committee: swapping one of these dishes for a popular one could bring students back on that night. Anonymous, dish-level feedback the mess never had before.</p>
      </div>
    </div>
  );
}

function Proof({ d, reload }) {
  const [msg, setMsg] = useState("");
  const readFile = (fn) => async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { await fn(await f.text()); setMsg(`Imported ${f.name}`); reload(); }
    catch (err) { setMsg(err.message); }
  };
  const p = d.proof;
  const r = (v) => (v == null ? "needs 3+ nights" : v.toFixed(2));

  return (
    <>
      <div className="card">
        <div className="row between">
          <h3>Predicted Skip Score vs what students actually did</h3>
          <div className="row">
            <label className="btn small ghost">Import survey CSV<input type="file" accept=".csv" hidden onChange={readFile(api.uploadSurvey)} /></label>
            <label className="btn small ghost">Import gate log CSV<input type="file" accept=".csv" hidden onChange={readFile(api.uploadGateLog)} /></label>
            {p.hasData && <button className="link" onClick={() => api.resetResearch().then(reload)}>Clear</button>}
          </div>
        </div>
        {msg && <p className="muted tiny">{msg}</p>}
        {p.hasData ? (
          <>
            <CompareChart ariaLabel="Skip Score vs survey skip rate by night"
              labels={p.rows.map((x) => x.day)}
              series={[
                { name: "Skip Score", color: ORANGE, values: p.rows.map((x) => x.score) },
                { name: "Skipped (survey %)", color: BLUE, values: p.rows.map((x) => x.surveySkipPct) },
              ]} />
            <div className="stats">
              <div><small>Correlation with survey skips</small><b>r = {r(p.rSurvey)}</b></div>
              <div><small>Correlation with gate deliveries</small><b>r = {r(p.rGate)}</b></div>
              <div><small>Survey responses</small><b>{d.survey?.responses ?? 0}</b></div>
              <div><small>Gate-log nights</small><b>{d.gateLog.length}</b></div>
            </div>
          </>
        ) : (
          <div className="empty">
            <p><b>No research data loaded yet.</b> This chart only ever shows real campus data, never sample numbers.</p>
            <p className="muted">To load it: (1) import the survey responses CSV from Google Forms, (2) import the gate log CSV (<code>research/gate-log-template.csv</code>) with rider counts for a few nights.</p>
          </div>
        )}
      </div>
      {p.hasData && (
        <div className="card">
          <h3>Table view</h3>
          <table className="data">
            <thead><tr><th>Night</th><th>Skip Score</th><th>Skipped (survey %)</th><th>Gate deliveries (avg)</th></tr></thead>
            <tbody>{p.rows.map((x) => <tr key={x.day}><td>{x.day}</td><td>{x.score}</td><td>{x.surveySkipPct ?? "–"}</td><td>{x.gateOrders ? Math.round(x.gateOrders) : "–"}</td></tr>)}</tbody>
          </table>
          {d.survey && (
            <div className="grid3">
              <Tally title="Would join a group order" t={d.survey.joinGroupOrder} />
              <Tally title="Usual order time" t={d.survey.orderTime} />
              <Tally title="Fixed drop time works?" t={d.survey.fixedDropTime} />
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Tally({ title, t }) {
  const total = Object.values(t || {}).reduce((a, b) => a + b, 0);
  if (!total) return null;
  return (
    <div>
      <h4>{title}</h4>
      <ul className="plain">{Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => <li key={k}>{k}: <b>{Math.round((100 * v) / total)}%</b> <span className="muted">({v})</span></li>)}</ul>
    </div>
  );
}

function Money({ d }) {
  const [q, setQ] = useState({ orders: d.economics.orders, costPerTrip: 60, bagsPerTrip: 6, restaurantsInPool: 4, studentFeeToday: 30 });
  const [e, setE] = useState(d.economics);
  useEffect(() => { api.economics(q).then(setE); }, [q]);
  const set = (k) => (ev) => setQ({ ...q, [k]: Number(ev.target.value) });

  return (
    <div className="grid2 money">
      <Glow>
      <div className="card hero">
        <h3>One hostel, one pool night</h3>
        <div className="kpi-row">
          <div className="kpi"><small>Delivery cost per order</small><b>{rupee(e.costPerOrderToday)} <span>→</span> {rupee(e.costPerOrderPooled)}</b></div>
          <div className="kpi"><small>Swiggy saves per order</small><b className="good">{rupee(e.savingPerOrder)}</b></div>
        </div>
        <div className="stats">
          <div><small>Rider trips</small><b>{e.tripsToday} → {e.tripsPooled}</b></div>
          <div><small>Student saves per order</small><b>{rupee(e.studentSavingPerOrder)}</b></div>
          <div><small>Saved per pool night</small><b>{rupee(e.savingPerNight)}</b></div>
          <div><small>Per hostel per month</small><b>{rupee(e.savingPerNight * 8)}</b></div>
        </div>
        <p className="tip-box">Monthly figure assumes 2 pool nights a week. The saving pays for free delivery and still leaves margin, while riders are paid 1.5× per batched trip.</p>
      </div>
      </Glow>
      <div className="card">
        <h3>Assumptions <span className="muted tiny">(edit to match your data)</span></h3>
        <label className="field">Orders from one hostel on a pool night<input type="number" value={q.orders} onChange={set("orders")} /></label>
        <label className="field">Last-mile cost per rider trip (₹)<input type="number" value={q.costPerTrip} onChange={set("costPerTrip")} /></label>
        <label className="field">Bags one rider carries<input type="number" value={q.bagsPerTrip} onChange={set("bagsPerTrip")} /></label>
        <label className="field">Restaurants in the pool<input type="number" value={q.restaurantsInPool} onChange={set("restaurantsInPool")} /></label>
        <label className="field">Delivery fee a student pays today (₹)<input type="number" value={q.studentFeeToday} onChange={set("studentFeeToday")} /></label>
        <p className="muted tiny">Source for trip cost: Redseer estimates ~₹60–65 delivery cost on a ₹200 food order.</p>
      </div>
    </div>
  );
}
