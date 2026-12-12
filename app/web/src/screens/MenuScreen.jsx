import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function MenuScreen({ onNext }) {
  const [menu, setMenu] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [engine, setEngine] = useState(null);
  const [editing, setEditing] = useState(null); // { day, meal, text }

  useEffect(() => {
    api.menu().then(setMenu).catch((e) => setErr(e.message));
    api.menuEngine().then(setEngine).catch(() => {});
  }, []);

  // Fix a misread cell: dishes are comma-separated.
  const saveCell = async () => {
    if (!editing) return;
    const { day, meal, text } = editing;
    const dishes = text.split(",").map((x) => x.trim()).filter(Boolean);
    const days = menu.days.map((d) => {
      if (d.day !== day) return d;
      const others = d.meals.filter((m) => m.meal !== meal);
      return { ...d, meals: dishes.length ? [...others, { meal, dishes }] : others };
    });
    setEditing(null);
    setMenu(await api.saveMenu({ ...menu, days, source: menu.source === "photo" ? "photo" : "edited" }));
  };

  const upload = async (file) => {
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setBusy(true); setErr("");
    try { setMenu(await api.uploadMenuPhoto(file)); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const meals = ["breakfast", "lunch", "snacks", "dinner"].filter((m) => menu?.days?.some((d) => d.meals.some((x) => x.meal === m)));

  return (
    <section>
      <p className="kicker">Step 1 · Once a week</p>
      <h1>Read the mess menu</h1>
      <p className="lead">Upload a photo of the weekly mess menu. AI turns it into a structured menu: day, meal, dishes. One upload covers the week.</p>

      <div className="grid2">
        <div className="card upload">
          <label className="drop">
            <input type="file" accept="image/*" onChange={(e) => upload(e.target.files[0])} hidden />
            {preview ? <img src={preview} alt="Menu photo" /> : <span><em>📷</em>Tap to upload a photo of the mess menu<small className="muted tiny">JPG or PNG · read on this laptop</small></span>}
          </label>
          {engine && (
            <p className={`tiny ${engine.ready ? "muted" : "warn"}`}>
              Reader: {engine.engine === "ollama" ? `Ollama · ${engine.model} (runs on this laptop)` : `Claude · ${engine.model}`}
              {engine.ready ? " · ready" : ` · not ready. ${engine.hint}`}
            </p>
          )}
          {busy && <p className="muted">Reading the menu… {engine?.engine === "ollama" ? "A local model can take 1–3 minutes." : ""}</p>}
          {err && <p className="error">{err}</p>}
          <button className="link" onClick={() => { setPreview(null); api.useSampleMenu().then(setMenu); }}>Use the sample menu instead</button>
        </div>

        <div className="card">
          <div className="row between">
            <h3>{menu?.hostel || "Hostel"} · weekly menu</h3>
            <span className={`badge ${menu?.source === "photo" ? "live" : "mock"}`}>
              {menu?.source === "photo" ? `Read from photo${menu.engine ? ` · ${menu.engine}` : ""}` : menu?.source === "edited" ? "Edited menu" : "Sample menu"}
            </span>
          </div>
          {menu && <p className="muted tiny">Click any cell to fix a misread dish (comma-separated).</p>}
          {menu && (
            <div className="table-wrap">
              <table className="menu">
                <thead><tr><th></th>{meals.map((m) => <th key={m}>{m}</th>)}</tr></thead>
                <tbody>
                  {menu.days.map((d) => (
                    <tr key={d.day}>
                      <th>{d.day}</th>
                      {meals.map((m) => {
                        const text = d.meals.find((x) => x.meal === m)?.dishes.join(", ") || "";
                        const isEditing = editing?.day === d.day && editing?.meal === m;
                        return (
                          <td key={m} className="editable" title="Click to fix" onClick={() => !isEditing && setEditing({ day: d.day, meal: m, text })}>
                            {isEditing ? (
                              <input autoFocus value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                                onBlur={saveCell} onKeyDown={(e) => { if (e.key === "Enter") saveCell(); if (e.key === "Escape") setEditing(null); }} />
                            ) : (text || "–")}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <div className="actions"><button className="btn" onClick={onNext}>Score this week →</button></div>
    </section>
  );
}
