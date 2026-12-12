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
  const cellText = (days, day, meal) => days.find((d) => d.day === day)?.meals.find((x) => x.meal === meal)?.dishes.join(", ") || "";
  const saveCell = async (moveNext = false) => {
    if (!editing) return;
    const { day, meal, text } = editing;
    const dishes = text.split(",").map((x) => x.trim()).filter(Boolean);
    const days = menu.days.map((d) => {
      if (d.day !== day) return d;
      const others = d.meals.filter((m) => m.meal !== meal);
      return { ...d, meals: dishes.length ? [...others, { meal, dishes }] : others };
    });
    const i = days.findIndex((d) => d.day === day);
    const nextDay = moveNext ? days[i + 1] : null;
    setEditing(nextDay ? { day: nextDay.day, meal, text: cellText(days, nextDay.day, meal) } : null);
    setMenu({ ...menu, days });
    setMenu(await api.saveMenu({ ...menu, days, source: menu.source === "photo" ? "photo" : "edited" }));
  };
  const startTyping = () => {
    const first = menu?.days?.[0];
    if (first) setEditing({ day: first.day, meal: "dinner", text: cellText(menu.days, first.day, "dinner") });
  };
  // No AI reader on this laptop: typing the menu is the main path, photo upload is optional.
  const manual = engine && !engine.ready;
  const friendlyErr = /ollama/i.test(err)
    ? "The free photo reader (Ollama) isn't running on this laptop. Type the menu on the right instead, or see \"Read photos automatically\" below."
    : err;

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
        lead="The weekly mess menu (day, meal, dishes) is all the system needs to predict demand for the week. In a pilot, AI reads it from the photo hostels already share; here you can also type it in." />

      <div className="grid2 menu-grid">
        {manual ? (
          <div className="card upload">
            <h3>1. Type this week's dinners</h3>
            <p className="muted">Copy the dinner dishes from your mess menu board into the table, one day at a time. Dinner is what decides whether students skip the mess.</p>
            <ol className="type-steps">
              <li>Click <b>Start typing</b> (or any cell in the table).</li>
              <li>Type the dishes separated by commas, e.g. <code>Lauki Chana, Dal, Roti, Rice</code>.</li>
              <li>Press <b>Enter</b> to save and jump to the next day. <b>Esc</b> cancels.</li>
            </ol>
            <button className="btn" onClick={startTyping}>Start typing Monday's dinner</button>
            <button className="btn ghost" onClick={() => { setEditing(null); api.useSampleMenu().then(setMenu); }}>Reset to the sample menu</button>
            {err && <p className="error">{friendlyErr}</p>}
            {engine.engine === "demo" ? (
              <p className="tiny muted">In the full app, AI reads this straight from a photo of the menu board.</p>
            ) : (
            <details className="engine">
              <summary><i className="dot sim" />Read photos automatically (optional, free)</summary>
              <p className="tiny muted">
                Install Ollama from ollama.com, open it, run <code>ollama pull qwen2.5vl:3b</code> once, then reload this page.
                No account or API key needed. The upload box appears here once it's ready.
              </p>
            </details>
            )}
          </div>
        ) : (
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
          {err && <p className="error">{friendlyErr}</p>}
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
        )}

        <div className="card">
          <div className="row between">
            <h3>2. The structured menu · {menu?.hostel || "Hostel"}</h3>
            {menu?.source === "photo" ? <Source kind="photo">Read from photo{menu.engine ? ` · ${menu.engine}` : ""}</Source>
              : menu?.source === "edited" ? <Source kind="sim">Typed in by hand</Source> : <Source kind="sample">Built-in menu</Source>}
          </div>
          {menu && <p className="muted tiny">Click any cell to type or correct dishes. Enter saves and moves to the next day.</p>}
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
                                placeholder="Dishes, comma-separated"
                                onBlur={() => saveCell()} onKeyDown={(e) => { if (e.key === "Enter") saveCell(true); if (e.key === "Escape") setEditing(null); }} />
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
