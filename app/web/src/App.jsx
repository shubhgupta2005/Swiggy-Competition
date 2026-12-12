import { useEffect, useState } from "react";
import { api } from "./api.js";
import MenuScreen from "./screens/MenuScreen.jsx";
import ScoreScreen from "./screens/ScoreScreen.jsx";
import PoolScreen from "./screens/PoolScreen.jsx";
import CartScreen from "./screens/CartScreen.jsx";
import GateScreen from "./screens/GateScreen.jsx";
import RiderScreen from "./screens/RiderScreen.jsx";
import Dashboard from "./screens/Dashboard.jsx";
import DemoControls from "./screens/DemoControls.jsx";

const STEPS = [
  { id: "menu", label: "Menu" },
  { id: "score", label: "Skip Score" },
  { id: "pool", label: "Hostel pool" },
  { id: "cart", label: "Cart" },
  { id: "gate", label: "Gate drop" },
  { id: "rider", label: "Rider" },
  { id: "dash", label: "Dashboards" },
];

export default function App() {
  // ?screen=dash etc. jumps straight to a screen (handy when recording the video).
  const [screen, setScreen] = useState(() => {
    const s = new URLSearchParams(location.search).get("screen");
    return STEPS.some((x) => x.id === s) ? s : "menu";
  });
  const [status, setStatus] = useState(null);
  const [poolDay, setPoolDay] = useState(null);
  const [deal, setDeal] = useState(null);
  const [order, setOrder] = useState(null);

  const refreshStatus = () => api.status().then(setStatus).catch(() => setStatus(null));
  useEffect(() => {
    refreshStatus();
    const q = new URLSearchParams(location.search).get("swiggy");
    if (q) history.replaceState(null, "", "/");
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
        <div className="brand">
          <span className="logo">MB</span>
          <div>
            <strong>Mess Bunk Mode</strong>
            <small>Predict the bad-menu nights. Pool the orders. One drop at the gate.</small>
          </div>
        </div>
        <div className="mcp">
          {status ? (
            <span className={`badge ${live ? "live" : "mock"}`}>
              Swiggy MCP: {live ? "LIVE" : "MOCK DATA"}
            </span>
          ) : <span className="badge mock">Server offline</span>}
          {live && status.swiggy.deliveringTo && (
            <span className="muted tiny">Delivering to: {status.swiggy.deliveringTo}</span>
          )}
          {live ? (
            <button className="link" onClick={() => api.logoutSwiggy().then(refreshStatus)}>Disconnect</button>
          ) : (
            <a className="btn small" href="/auth/swiggy/login">Connect Swiggy</a>
          )}
        </div>
      </header>

      <nav className="steps" aria-label="Prototype screens">
        {STEPS.map((s, i) => (
          <button key={s.id} className={i === idx ? "active" : i < idx ? "done" : ""} onClick={() => go(s.id)} aria-current={i === idx ? "step" : undefined}>
            <span className="dot">{i < idx ? "✓" : i + 1}</span>{s.label}
          </button>
        ))}
      </nav>
      <div className="progress"><i style={{ width: `${((idx + 1) / STEPS.length) * 100}%` }} /></div>
      </div>

      <main key={screen} className="screen">
        {screen === "menu" && <MenuScreen onNext={() => go("score")} />}
        {screen === "score" && <ScoreScreen today={status?.today} onOpenPool={(d) => { setPoolDay(d); go("pool"); }} />}
        {screen === "pool" && <PoolScreen day={poolDay} live={live} onPick={(d, day) => { setDeal({ ...d, day }); go("cart"); }} />}
        {screen === "cart" && <CartScreen deal={deal} onBack={() => go("pool")} onPaid={(o) => { setOrder(o); go("gate"); }} />}
        {screen === "gate" && <GateScreen order={order} onBack={() => go("pool")} onRider={() => go("rider")} />}
        {screen === "rider" && <RiderScreen onDash={() => go("dash")} />}
        {screen === "dash" && <Dashboard />}
      </main>

      <nav className="pager" aria-label="Previous and next screen">
        {prev && <button onClick={() => go(prev.id)}><small>← Back</small><b>{prev.label}</b></button>}
        {next && <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{next.label}</b></button>}
      </nav>

      <DemoControls live={live} onChange={() => { setOrder(null); refreshStatus(); }} />

      <footer>
        Student prototype for Swiggy Food for Thought 2.0. Pool members and gate delivery are simulated.
        No real orders are placed: the app never calls Swiggy's place-order tool.
      </footer>
    </div>
  );
}
