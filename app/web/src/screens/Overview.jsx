import { useEffect, useState } from "react";
import { api, rupee } from "../api.js";
import { Glow, Source, Term } from "../ui.jsx";

// The landing page: what this is, why it matters, how to read the prototype.
// A reviewer should understand the whole idea here before clicking anything.

const CHAPTERS = [
  {
    n: 1, title: "Predict", go: "menu", who: "Runs automatically",
    text: "AI reads the weekly mess menu photo and gives every dinner a Skip Score. Bad-menu nights are flagged a day ahead.",
  },
  {
    n: 2, title: "Pool", go: "pool", who: "Student",
    text: "On a flagged night, students get one alert, pick from 3–5 curated restaurants and pay ₹0 delivery once 10 people join.",
  },
  {
    n: 3, title: "Deliver", go: "rider", who: "Delivery partner",
    text: "Orders from the same restaurant ride together. One drop at the hostel gate, collected with an OTP.",
  },
  {
    n: 4, title: "Impact", go: "dash", who: "Swiggy · restaurants · mess",
    text: "Restaurants get a prep forecast, Swiggy plans riders a day ahead, and the mess learns which dishes drive students away.",
  },
];

const WINS = [
  ["Students", "Free delivery on bad-mess nights, meals under ₹150, one pickup at the gate."],
  ["Swiggy", "Predictable, batchable demand: fewer trips, lower delivery cost per order, riders planned a day ahead."],
  ["Restaurants", "A next-day order forecast and a featured campus combo, so they cook to the slot."],
  ["Mess committee", "Anonymous dish-level feedback it never had, to fix the menus students skip."],
];

export default function Overview({ go }) {
  const [e, setE] = useState(null);
  useEffect(() => { api.economics({ orders: 60 }).then(setE).catch(() => {}); }, []);

  return (
    <div className="overview">
      <section className="hero-block">
        <p className="over-eyebrow">Swiggy Food for Thought 2.0 · working prototype</p>
        <h1>Every hostel's mess menu is a demand forecast nobody reads.</h1>
        <p className="hero-lead">
          <b>Mess Bunk Mode</b> reads the menu, predicts the nights students will skip the mess, and turns a hostel's scattered
          dinner orders into a few <Term k="batched trip">batched trips</Term> with one drop at the gate.
        </p>
        <div className="row hero-cta">
          <button className="btn lg" onClick={() => go("menu")}>Start the walkthrough →</button>
          <button className="btn ghost lg" onClick={() => go("dash")}>Skip to business impact</button>
        </div>
        <p className="muted tiny">7 short screens, about 3 minutes. Use the steps at the top or the Next button at the bottom.</p>
      </section>

      <Glow>
      <section className="compare" aria-label="Before and after on one bad-menu night">
        <div className="compare-col before">
          <small className="label">Today, on a bad-menu night</small>
          <ul>
            <li><b>60</b> students order separately</li>
            <li><b>{e?.tripsToday ?? 60}</b> rider trips, {e?.tripsToday ?? 60} waits at the gate</li>
            <li><b>{rupee(e?.costPerOrderToday ?? 60)}</b> delivery cost per order</li>
          </ul>
        </div>
        <div className="compare-arrow" aria-hidden="true">→</div>
        <div className="compare-col after">
          <small className="label">With Mess Bunk Mode</small>
          <ul>
            <li><b>1</b> <Term k="hostel pool">hostel pool</Term>, opened a day ahead</li>
            <li><b>{e?.tripsPooled ?? 12}</b> batched trips, 1 <Term k="gate drop">gate drop</Term></li>
            <li><b>{rupee(e?.costPerOrderPooled ?? 18)}</b> per order · <b>₹0</b> delivery for students</li>
          </ul>
        </div>
      </section>
      </Glow>

      <section>
        <h2 className="section-title">How it works</h2>
        <div className="chapters">
          {CHAPTERS.map((c) => (
            <Glow key={c.n}>
            <button className="chapter" onClick={() => go(c.go)}>
              <span className="chapter-n">{c.n}</span>
              <b>{c.title}</b>
              <small className="muted">{c.who}</small>
              <p>{c.text}</p>
              <span className="chapter-go">See it →</span>
            </button>
            </Glow>
          ))}
        </div>
      </section>

      <div className="grid2">
        <section className="card">
          <h3>Who wins</h3>
          <dl className="wins">
            {WINS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </section>
        <section className="card">
          <h3>How to read this prototype</h3>
          <p className="muted tiny">Every number and list is labelled with where it comes from.</p>
          <ul className="legend-list">
            <li><Source kind="live" /> <span>Fetched right now from Swiggy through the <Term>Swiggy MCP</Term> (when connected).</span></li>
            <li><Source kind="snapshot" /> <span>Real Swiggy results saved from an earlier sweep near campus.</span></li>
            <li><Source kind="sample" /> <span>Realistic sample data, used when Swiggy isn't connected.</span></li>
            <li><Source kind="sim" /> <span>Things a pilot would do for real: other students joining, payment, the gate handover.</span></li>
          </ul>
          <p className="safe-note">No real orders are ever placed. The app blocks Swiggy's place-order tool in code.</p>
        </section>
      </div>
    </div>
  );
}
