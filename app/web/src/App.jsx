import { useEffect, useState } from "react";
import { api, DEMO } from "./api.js";
import Overview from "./screens/Overview.jsx";
import MenuScreen from "./screens/MenuScreen.jsx";
import ScoreScreen from "./screens/ScoreScreen.jsx";
import PoolScreen from "./screens/PoolScreen.jsx";
import CartScreen from "./screens/CartScreen.jsx";
import GateScreen from "./screens/GateScreen.jsx";
import RiderScreen from "./screens/RiderScreen.jsx";
import Dashboard from "./screens/Dashboard.jsx";
import DemoControls from "./screens/DemoControls.jsx";

// The walkthrough, grouped into the four chapters of the story.
// `hint` is shown on the Next button so a viewer always knows what comes next and why.
const STEPS = [
  { id: "intro", label: "Overview", chapter: null, hint: "What this is" },
  { id: "menu", label: "Read the menu", chapter: "Predict", hint: "AI reads the weekly mess menu" },
  { id: "score", label: "Skip Score", chapter: "Predict", hint: "Which nights will students skip?" },
  { id: "pool", label: "Join the pool", chapter: "Student", hint: "The student's 5:30 pm alert" },
  { id: "cart", label: "Cart", chapter: "Student", hint: "A real Swiggy cart, ₹0 delivery" },
  { id: "gate", label: "Gate pickup", chapter: "Student", hint: "One drop, collected with an OTP" },
  { id: "rider", label: "Rider", chapter: "Deliver", hint: "The delivery partner's batched trip" },
  { id: "dash", label: "Impact", chapter: "Impact", hint: "Restaurants, Swiggy ops and the mess" },
];
const CHAPTERS = ["Predict", "Student", "Deliver", "Impact"];

export default function App() {
  // ?screen=dash etc. jumps straight to a screen (handy when recording the video).
  const [screen, setScreen] = useState(() => {
    const s = new URLSearchParams(location.search).get("screen");
    return STEPS.some((x) => x.id === s) ? s : "intro";
  });
  const [status, setStatus] = useState(null);
  const [poolDay, setPoolDay] = useState(null);
  const [deal, setDeal] = useState(null);
  const [order, setOrder] = useState(null);

  const refreshStatus = () => api.status().then(setStatus).catch(() => setStatus(null));
  useEffect(() => {
    refreshStatus();
    const q = new URLSearchParams(location.search).get("swiggy");
    if (q) history.replaceState(null, "", location.pathname);
  }, []);

  const live = status?.swiggy?.connected;
  const go = (s) => { setScreen(s); window.scrollTo(0, 0); };
  const idx = STEPS.findIndex((s) => s.id === screen);
  const prev = STEPS[idx - 1];
  const next = STEPS[idx + 1];

  return (
    <div className="app">
      <div className="chrome">
        <header className="topbar">
          <button className="brand" onClick={() => go("intro")} aria-label="Mess Bunk Mode: back to overview">
            <span className="logo" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 11h16a8 8 0 0 1-16 0Z" /><path d="M9 7c0-1.5 1-2 1-3.5M14 7c0-1.5 1-2 1-3.5" />
              </svg>
            </span>
            <span className="brand-text">
              <strong>Mess Bunk Mode</strong>
              <small>Bad mess menu → pooled Swiggy orders → one drop at the gate</small>
            </span>
          </button>
          <div className="mcp">
            {DEMO ? (
              <span className="conn" title="This online demo runs entirely in your browser on sample data. The full app connects to Swiggy."><i />Online demo · sample data</span>
            ) : status ? (
              <span className={`conn ${live ? "on" : ""}`} title={live ? "Restaurants, menus and carts come from Swiggy right now" : "Swiggy isn't connected, so screens use sample or saved Swiggy data"}>
                <i />{live ? "Swiggy connected" : <>Swiggy not connected<span className="hide-sm"> · sample data</span></>}
              </span>
            ) : <span className="conn off"><i />Server offline</span>}
            {live && status.swiggy.deliveringTo && <span className="muted tiny hide-sm">to {status.swiggy.deliveringTo}</span>}
            {DEMO ? null : live ? (
              <button className="link" onClick={() => api.logoutSwiggy().then(refreshStatus)}>Disconnect</button>
            ) : (
              <a className="btn small ghost" href="/auth/swiggy/login">Connect Swiggy</a>
            )}
          </div>
        </header>

        <nav className="steps" aria-label="Walkthrough">
          <button className={`step intro ${screen === "intro" ? "active" : ""}`} onClick={() => go("intro")} aria-current={screen === "intro" ? "step" : undefined}>
            Overview
          </button>
          {CHAPTERS.map((c, ci) => (
            <div key={c} className="chapter-group">
              <small className="chapter-label">{ci + 1} · {c}</small>
              <div className="chapter-steps">
                {STEPS.map((s, i) => s.chapter !== c ? null : (
                  <button key={s.id} className={`step ${i === idx ? "active" : i < idx ? "done" : ""}`} onClick={() => go(s.id)} aria-current={i === idx ? "step" : undefined}>
                    <span className="dot">{i}</span>{s.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <main key={screen} className="screen">
        {screen === "intro" && <Overview go={go} />}
        {screen === "menu" && <MenuScreen />}
        {screen === "score" && <ScoreScreen today={status?.today} onOpenPool={(d) => { setPoolDay(d); go("pool"); }} />}
        {screen === "pool" && <PoolScreen day={poolDay} live={live} onPick={(d, day) => { setDeal({ ...d, day }); go("cart"); }} />}
        {screen === "cart" && <CartScreen deal={deal} onPickDefault={setDeal} onBack={() => go("pool")} onPaid={(o) => { setOrder(o); go("gate"); }} />}
        {screen === "gate" && <GateScreen order={order} onBack={() => go("cart")} onRider={() => go("rider")} />}
        {screen === "rider" && <RiderScreen />}
        {screen === "dash" && <Dashboard />}
      </main>

      {screen !== "intro" && (
        <nav className="pager" aria-label="Previous and next screen">
          {prev && <button onClick={() => go(prev.id)}><small>← Back</small><b>{prev.label}</b></button>}
          {next && (
            <button className="next" onClick={() => go(next.id)}>
              <small>Next · {next.hint}</small><b>{next.label} →</b>
            </button>
          )}
        </nav>
      )}

      <footer>
        <span>Student prototype for Swiggy Food for Thought 2.0. Other pool members, payment and the gate handover are simulated; no real orders are placed.</span>
        <DemoControls live={live} onChange={() => { setOrder(null); refreshStatus(); }} />
      </footer>
    </div>
  );
}
