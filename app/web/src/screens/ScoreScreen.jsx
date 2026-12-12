import { useEffect, useState } from "react";
import { api } from "../api.js";
import { ScreenHeader, Term } from "../ui.jsx";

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

  const poolNights = data.days.filter((d) => d.poolOpen);

  return (
    <section>
      <ScreenHeader step={2} who="system" when="The day before"
        title="Which dinners will students skip?"
        lead={<>Each dinner gets a <Term>Skip Score</Term> from 0 to 100, based on how much students dislike the dishes on the menu. At 70 or above, a <Term>hostel pool</Term> opens for that night, a day in advance.</>} />

      <div className="card">
        <div className="row between score-summary">
          <p>
            <b>{poolNights.length} pool night{poolNights.length === 1 ? "" : "s"} this week</b>
            {poolNights.length > 0 && <span className="muted">: {poolNights.map((d) => `${d.day} (${d.worstDish})`).join(", ")}</span>}
          </p>
          <span className="legend-inline"><i className="sw low" />Below 70: normal night <i className="sw high" />70+: pool opens</span>
        </div>
        <div className="heatmap" role="list">
          {data.days.map((d) => (
            <button
              key={d.day}
              role="listitem"
              className={`cell ${d.poolOpen ? "hot" : ""} ${sel === d.day ? "sel" : ""}`}
              onClick={() => setSel(d.day)}
              onMouseEnter={() => setHover(d.day)}
              onMouseLeave={() => setHover(null)}
              aria-label={`${d.day}: Skip Score ${d.score}, ${d.menu.join(", ")}${d.poolOpen ? ", pool night" : ""}`}
              aria-pressed={sel === d.day}
            >
              <span className="d">{d.day}{d.day === today ? " · today" : ""}</span>
              <span className="s">{d.score}</span>
              <span className="bar"><i style={{ width: `${d.score}%` }} /><em style={{ left: "70%" }} /></span>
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
        <p className="muted tiny">Click a night to see why it scored that way.</p>
      </div>

      {day && (
        <div className="grid2">
          <div className="card">
            <h3>Why {day.day} scored {day.score}</h3>
            <p className="muted">{day.menu.join(" · ")}</p>
            <table className="breakdown">
              <tbody>
                {day.parts.map((p) => (
                  <tr key={p.label}><td>{p.label}</td><td className={p.value < 0 ? "neg" : ""}>{p.value > 0 ? "+" : ""}{p.value}</td></tr>
                ))}
                <tr className="total"><td>Skip Score</td><td>{day.score}</td></tr>
              </tbody>
            </table>
            <p className="muted tiny">Add context the menu can't see:</p>
            <div className="chips">
              <button className={`chip ${ctx.examEve ? "on" : ""}`} onClick={() => toggle("examEve")}>📚 Exam eve</button>
              <button className={`chip ${ctx.rain ? "on" : ""}`} onClick={() => toggle("rain")}>🌧 Rain</button>
            </div>
          </div>
          <div className="card">
            <h3>What it means for {day.day} night</h3>
            <label className="field">Students in hostel
              <input type="number" defaultValue={data.hostelSize} min="50" step="50" onBlur={(e) => setSize(e.target.value)} />
            </label>
            <p className="big">~{day.forecast} <small>orders expected, 8:00–8:45 pm</small></p>
            {day.poolOpen ? (
              <button className="btn" onClick={() => onOpenPool(day.day)}>Open the {day.day} hostel pool →</button>
            ) : (
              <p className="muted">Below 70, so no pool: students eat at the mess or order as usual. Pick a darker night above to open a pool.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
