// Small shared pieces that make every screen read the same way for a first-time viewer:
// who is on screen, which step this is, and what is real vs simulated.
import { useState } from "react";
import BorderGlow from "./components/BorderGlow.jsx";

export const PERSONAS = {
  system: { label: "Mess Bunk Mode", note: "runs automatically" },
  student: { label: "Student" },
  rider: { label: "Delivery partner" },
  business: { label: "Swiggy · restaurants · mess" },
};

/** The top of every screen: persona + step, a plain title and one sentence of context. */
export function ScreenHeader({ step, total = 7, who, when, title, lead }) {
  const p = PERSONAS[who];
  return (
    <header className="screen-head">
      <div className="eyebrow">
        {p && <span className={`persona ${who}`}>{p.label}</span>}
        {step && <span>Step {step} of {total}</span>}
        {when && <span>{when}</span>}
      </div>
      <h1>{title}</h1>
      {lead && <p className="lead">{lead}</p>}
    </header>
  );
}

const GLOSSARY = {
  "Skip Score": "A 0–100 prediction of how many students will skip tonight's mess dinner, based on the dishes on the menu. 70+ opens a hostel pool.",
  "hostel pool": "A shared order window for one hostel and one night. Students order from 3–5 curated restaurants and everything arrives together.",
  "Swiggy MCP": "Swiggy's official tool interface (Model Context Protocol). The prototype uses it to search real restaurants, read menus and build real carts.",
  "batched trip": "One rider carrying several orders from the same restaurant to the same drop point, instead of one rider per order.",
  "gate drop": "All pool orders are handed over at one hostel gate at a fixed time. Students collect with an OTP.",
};

/** A term with a dotted underline that explains itself on hover or focus. */
export function Term({ children, k }) {
  const [open, setOpen] = useState(false);
  const text = GLOSSARY[k || children];
  if (!text) return children;
  return (
    <span className="term" tabIndex={0} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>
      {children}
      {open && <span className="term-tip" role="tooltip"><b>{k || children}</b>{text}</span>}
    </span>
  );
}

const SOURCES = {
  live: { cls: "live", label: "Live Swiggy data" },
  snapshot: { cls: "snap", label: "Swiggy data snapshot" },
  sample: { cls: "mock", label: "Sample data" },
  sim: { cls: "sim", label: "Simulated" },
  photo: { cls: "live", label: "Read from photo" },
};

/** One badge vocabulary for data provenance, used everywhere. */
export function Source({ kind, children }) {
  const s = SOURCES[kind] || SOURCES.sample;
  return <span className={`badge ${s.cls}`}>{children || s.label}</span>;
}

export const sourceKind = (src) => (src === "swiggy-mcp" ? "live" : src === "swiggy-snapshot" ? "snapshot" : "sample");

/** A friendly placeholder when a screen needs an earlier step first. */
export function EmptyStep({ title, text, action, onAction }) {
  return (
    <div className="empty-step">
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      {action && <button className="btn" onClick={onAction}>{action}</button>}
    </div>
  );
}

/** BorderGlow with the app's warm palette, so every glowing card matches. */
export function Glow({ children, className = "", radius = 14 }) {
  return (
    <BorderGlow className={`glow ${className}`} backgroundColor="#ffffff" borderRadius={radius}
      glowColor="24 95 62" glowRadius={28} glowIntensity={0.9} edgeSensitivity={25} coneSpread={22}
      colors={["#ff8a3d", "#ffc078", "#e2550b"]} fillOpacity={0.35}>
      {children}
    </BorderGlow>
  );
}
