import { useEffect, useState } from "react";
import { api, rupee } from "../api.js";
import { Phone } from "./Stage.jsx";

export default function RiderScreen({ onDash }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api.rider().then(setD).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="error">{err}</p>;
  if (!d) return <p className="muted">Loading…</p>;

  const t = d.yourTrip;
  const p = d.payout;
  const perHourSingle = Math.round((p.perSingleTrip * 60) / p.singleTripMin);
  const perHourBatch = Math.round((p.perBatchTrip * 60) / p.batchTripMin);

  return (
    <section>
      <p className="kicker">Step 6 · Delivery partner · 8:10 pm</p>
      <h1>Delivery partner: one pickup, one drop</h1>
      <p className="lead">
        Tonight's {d.pool.hostel} pool has {d.pool.count} orders. Instead of {d.pool.count} separate trips and {d.pool.count} waits at the gate,
        they go out as <b>{d.trips.length} batched trips</b>.
      </p>

      <div className="grid2">
        {t && (
          <div className="phone-wrap">
            <Phone time="8:10">
              <div className="notif"><span className="app-ico">🛵</span><span className="notif-body"><b>New batch · Trip {t.trip}</b><span>{t.bags.length} bags · drop at {d.pool.gate}, {d.pool.dropLabel}</span></span></div>
              <ol className="timeline">
                <li className="done"><b>Pick up at {t.restaurant}</b><small>One counter, {t.bags.length} labelled bags, ready by 8:10 pm</small></li>
                <li><b>Drop at {d.pool.hostel}, {d.pool.gate}</b><small>One stop. Students show their OTP, no calls, no waiting</small></li>
              </ol>
              <h3>Bags on this trip</h3>
              <table className="data">
                <thead><tr><th>Bag</th><th>Name</th><th>Room</th><th>Item</th></tr></thead>
                <tbody>
                  {t.bags.map((b) => (
                    <tr key={b.bag} className={b.you ? "you" : ""}>
                      <td>#{b.bag}</td><td>{b.name}{b.you ? " (you)" : ""}</td><td>{b.room}</td><td>{b.item}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="stats">
                <div><small>This trip pays</small><b>{rupee(p.perBatchTrip)}</b></div>
                <div><small>Per hour (batched)</small><b>{rupee(perHourBatch)}</b></div>
              </div>
            </Phone>
          </div>
        )}

        <div>
          <div className="card">
            <h3>All trips tonight</h3>
            <table className="data">
              <thead><tr><th>Trip</th><th>Restaurant</th><th>Bags</th></tr></thead>
              <tbody>{d.trips.map((x) => <tr key={x.trip}><td>{x.trip}</td><td>{x.restaurant}</td><td>{x.bags.length}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="card">
            <h3>Why riders win</h3>
            <div className="stats">
              <div><small>Single-order trip</small><b>{rupee(p.perSingleTrip)} / {p.singleTripMin} min</b></div>
              <div><small>Batched trip</small><b>{rupee(p.perBatchTrip)} / {p.batchTripMin} min</b></div>
              <div><small>Earnings per hour</small><b>{rupee(perHourSingle)} → {rupee(perHourBatch)}</b></div>
              <div><small>Waits at the gate</small><b>{d.pool.count} → {d.trips.length}</b></div>
            </div>
            <p className="muted tiny">Assumptions: ₹60 per single-order trip (~₹60–65 last-mile cost, Redseer); batched trips pay 1.5×. Other students in the pool are simulated; room numbers are masked.</p>
          </div>
          <button className="link" onClick={onDash}>See the restaurant, mess and Swiggy dashboards →</button>
        </div>
      </div>
    </section>
  );
}
