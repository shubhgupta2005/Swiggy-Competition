import { useState } from "react";
import { api } from "../api.js";

// Controls for re-recording the video. Collapsed by default so they stay out of the shot.
export default function DemoControls({ live, onChange }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const run = (label, fn) => async () => {
    setMsg("…");
    try { await fn(); setMsg(`${label}: done`); onChange?.(); }
    catch (e) { setMsg(`${label}: ${e.message}`); }
  };

  return (
    <div className="demo">
      <button className="link" onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"} presenter controls</button>
      {open && (
        <div className="row">
          <button className="chip" onClick={run("Pool reset", api.resetDemo)}>↺ Reset pool & countdown</button>
          <button className="chip" onClick={run("Ratings cleared", api.resetRatings)}>Clear 👍/👎 ratings</button>
          {live && <button className="chip" onClick={run("Swiggy cart cleared", api.clearCart)}>🗑 Clear my real Swiggy cart</button>}
          <span className="muted tiny">{msg}</span>
        </div>
      )}
    </div>
  );
}
