import { useState } from "react";

const INK = "#3b2a1a", MUTED = "#8a7a6a", GRID = "#eee4da";
export const ORANGE = "#e8590c", BLUE = "#1c7ed6";

/** Single-series vertical bars. data: [{ label, value, highlight, tip }] */
export function BarChart({ data, height = 200, unit = "", ariaLabel }) {
  const [hover, setHover] = useState(null);
  const W = 560, H = height, pad = { l: 36, r: 8, t: 18, b: 26 };
  const raw = Math.max(1, ...data.map((d) => d.value));
  const stepV = raw <= 10 ? 5 : raw <= 50 ? 10 : raw <= 100 ? 20 : raw <= 250 ? 50 : 100;
  const max = Math.ceil((raw * 1.1) / stepV) * stepV;
  const bw = (W - pad.l - pad.r) / data.length;
  const y = (v) => H - pad.b - ((H - pad.t - pad.b) * v) / max;
  const ticks = Array.from({ length: max / stepV + 1 }, (_, i) => i * stepV).filter((t, i, a) => a.length <= 6 || i % 2 === 0);

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={MUTED}>{t}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.l + i * bw + bw * 0.2, w = bw * 0.6, top = y(d.value), h = H - pad.b - top;
          return (
            <g key={d.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.l + i * bw} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent" />
              <path d={`M${x},${H - pad.b} V${top + 4} Q${x},${top} ${x + 4},${top} H${x + w - 4} Q${x + w},${top} ${x + w},${top + 4} V${H - pad.b} Z`}
                fill={d.highlight ? ORANGE : "#ffc9a3"} opacity={hover === null || hover === i ? 1 : 0.6} />
              {d.highlight && <text x={x + w / 2} y={top - 5} textAnchor="middle" fontSize="11" fill={INK}>{d.value}{unit}</text>}
              <text x={x + w / 2} y={H - 8} textAnchor="middle" fontSize="11" fill={MUTED}>{d.label}</text>
            </g>
          );
        })}
      </svg>
      {hover !== null && <div className="chart-tip">{data[hover].tip || `${data[hover].label}: ${data[hover].value}${unit}`}</div>}
    </div>
  );
}

/** Two series on one 0–100 axis, by day. series: [{ name, color, values: (number|null)[] }] */
export function CompareChart({ labels, series, height = 230, ariaLabel }) {
  const [hover, setHover] = useState(null);
  const W = 560, H = height, pad = { l: 36, r: 96, t: 14, b: 26 };
  const step = (W - pad.l - pad.r) / (labels.length - 1);
  const x = (i) => pad.l + i * step;
  const y = (v) => H - pad.b - ((H - pad.t - pad.b) * v) / 100;

  return (
    <div className="chart">
      <div className="legend">
        {series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
        {[0, 50, 100].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={MUTED}>{t}</text>
          </g>
        ))}
        {labels.map((l, i) => <text key={l} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill={MUTED}>{l}</text>)}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke={MUTED} strokeDasharray="3 3" />}
        {series.map((s) => {
          const pts = s.values.map((v, i) => (v == null ? null : [x(i), y(v)]));
          const segs = pts.filter(Boolean).map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
          const last = pts.map((p, i) => [p, i]).filter(([p]) => p).pop();
          return (
            <g key={s.name}>
              <path d={segs} fill="none" stroke={s.color} strokeWidth="2" />
              {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />)}
              {last && <text x={last[0][0] + 10} y={last[0][1] + 4} fontSize="11" fill={INK}>{s.name}</text>}
            </g>
          );
        })}
        {labels.map((l, i) => (
          <rect key={l} x={x(i) - step / 2} y={pad.t} width={step} height={H - pad.t - pad.b} fill="transparent"
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
        ))}
      </svg>
      {hover !== null && (
        <div className="chart-tip">
          <b>{labels[hover]}</b>{series.map((s) => <span key={s.name}> · {s.name}: {s.values[hover] ?? "no data"}</span>)}
        </div>
      )}
    </div>
  );
}
