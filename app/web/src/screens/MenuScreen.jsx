import { useEffect, useState } from "react";
import { api } from "../api.js";
import { ScreenHeader, Source } from "../ui.jsx";

export default function MenuScreen() {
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
      <ScreenHeader step={1} who="system" when="Once a week"
        title="Read the mess menu"
        lead="Hostels pin the week's mess menu as a photo. An AI model turns that photo into a structured menu (day, meal, dishes), which is all the system needs to predict demand for the week." />

      <div className="grid2 menu-grid">
        <div className="card upload">
          <h3>1. Upload this week's menu photo</h3>
          <label className="drop">
            <input type="file" accept="image/*" onChange={(e) => upload(e.target.files[0])} hidden />
            {preview ? <img src={preview} alt="Menu photo" /> : (
              <span>
                <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="3" /><circle cx="12" cy="13" r="3.5" /><path d="M8 6l1.5-2h5L16 6" /></svg>
                <b>Click to upload a photo of the mess menu</b>
                <small className="muted tiny">JPG or PNG</small>
              </span>
            )}
          </label>
          {busy && <p className="muted"><span className="spinner" /> Reading the menu… {engine?.engine === "ollama" ? "A local model can take 1–3 minutes." : ""}</p>}
          {err && <p className="error">{err}</p>}
          <div className="or"><span>or</span></div>
          <button className="btn ghost" onClick={() => { setPreview(null); api.useSampleMenu().then(setMenu); }}>Use the sample menu</button>
          {engine && (
            <details className="engine">
              <summary>
                <i className={`dot ${engine.ready ? "live" : "sim"}`} />
                AI reader {engine.ready ? "ready" : "offline: photo upload needs it, the sample menu works without it"}
              </summary>
              <p className="tiny muted">
                {engine.engine === "ollama" ? `Ollama · ${engine.model}, running locally on this laptop.` : `Claude · ${engine.model}.`}
                {!engine.ready && ` ${engine.hint}`}
              </p>
            </details>
          )}
        </div>

        <div className="card">
          <div className="row between">
            <h3>2. The structured menu · {menu?.hostel || "Hostel"}</h3>
            {menu?.source === "photo" ? <Source kind="photo">Read from photo{menu.engine ? ` · ${menu.engine}` : ""}</Source>
              : menu?.source === "edited" ? <Source kind="sim">Edited by hand</Source> : <Source kind="sample">Sample menu</Source>}
          </div>
          {menu && <p className="muted tiny">Dinner is what drives skipping. Click any cell to correct a misread dish.</p>}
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
    </section>
  );
}
