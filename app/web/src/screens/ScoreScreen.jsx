import { useEffect, useState } from "react";
import { api, scoreColor, scoreInk } from "../api.js";

export default function ScoreScreen({ today, onOpenPool }) {
  const [data, setData] = useState(null);
  const [sel, setSel] = useState(null);
  const [hover, setHover] = useState(null);

  const load = () => api.scores().then((d) => { setData(d); setSel((s) => s || d.days.find((x) => x.poolOpen)?.day || d.days[0].day); });
  useEffect(() => { load(); }, []);
  if (!data) return <p className="muted">Loading…</p>;

  const day = data.days.find((d) => d.day === sel);
  const ctx = data.contextByDay[sel] || {};
  const toggle = async (key) => {
    const next = { ...data.contextByDay, [sel]: { ...ctx, [key]: !ctx[key] } };
    await api.saveSettings({ contextByDay: next });
    load();
  };
  const setSize = async (v) => { await api.saveSettings({ hostelSize: v }); load(); };

  return (
    <section>
      <p className="kicker">Step 2 · The day before</p>
      <h1>Skip Score: this week's dinners</h1>
      <p className="lead">0–100: how likely the hostel is to skip the mess. At 70+ a hostel pool opens for that night.</p>

      <div className="card">
        <div className="heatmap" role="list">
          {data.days.map((d) => (
            <button
              key={d.day}
              role="listitem"
              className={`cell ${sel === d.day ? "sel" : ""}`}
              style={{ background: scoreColor(d.score), color: scoreInk(d.score) }}
              onClick={() => setSel(d.day)}
              onMouseEnter={() => setHover(d.day)}
              onMouseLeave={() => setHover(null)}
              aria-label={`${d.day}: Skip Score ${d.score}, ${d.menu.join(", ")}`}
            >
              <span className="d">{d.day}{d.day === today ? " · today" : ""}</span>
              <span className="s">{d.score}</span>
              <span className="m">{d.score >= 50 ? d.worstDish : d.menu[0]}</span>
              {d.poolOpen && <span className="flag">Pool night</span>}
              {hover === d.day && (
                <span className="tip">
                  <b>{d.day} dinner</b><br />{d.menu.join(", ")}<br />Skip Score {d.score} · ~{d.forecast} orders
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="legend-ramp">
          <span>0 · will eat at mess</span>
          <div className="ramp">{[5, 25, 42, 58, 75, 95].map((s) => <i key={s} style={{ background: scoreColor(s) }} />)}</div>
          <span>100 · will skip</span>
        </div>
      </div>

      {day && (
        <div className="grid2">
          <div className="card">
            <h3>{day.day} dinner: why {day.score}?</h3>
            <p className="muted">{day.menu.join(" · ")}</p>
            <table className="breakdown">
              <tbody>
                {day.parts.map((p) => (
                  <tr key={p.label}><td>{p.label}</td><td className={p.value < 0 ? "neg" : ""}>{p.value > 0 ? "+" : ""}{p.value}</td></tr>
                ))}
                <tr className="total"><td>Skip Score</td><td>{day.score}</td></tr>
              </tbody>
            </table>
            <div className="chips">
              <button className={`chip ${ctx.examEve ? "on" : ""}`} onClick={() => toggle("examEve")}>📚 Exam eve</button>
              <button className={`chip ${ctx.rain ? "on" : ""}`} onClick={() => toggle("rain")}>🌧 Rain</button>
            </div>
          </div>
          <div className="card">
            <h3>Forecast</h3>
            <label className="field">Students in hostel
              <input type="number" defaultValue={data.hostelSize} min="50" step="50" onBlur={(e) => setSize(e.target.value)} />
            </label>
            <p className="big">~{day.forecast} <small>orders expected, 8:00–8:45 pm</small></p>
            {day.poolOpen ? (
              <button className="btn" onClick={() => onOpenPool(day.day)}>Open the {day.day} hostel pool →</button>
            ) : (
              <p className="muted">Score below 70: no pool tonight. Students order as usual.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
