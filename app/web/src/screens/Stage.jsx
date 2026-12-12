// Layout for the phone screens: what's happening (left) + the phone (right).
// The left column narrates the video and names the Swiggy MCP tools in use.

export function Phone({ time = "5:30", children }) {
  return (
    <div className="phone">
      <div className="statusbar" aria-hidden="true">
        <span>{time}</span>
        <span className="island" />
        <span className="sig">5G <span className="batt" /></span>
      </div>
      {children}
    </div>
  );
}

export default function Stage({ kicker, title, points = [], tools = [], simulated, time, children }) {
  return (
    <section className="stage">
      <div className="stage-copy">
        <p className="kicker">{kicker}</p>
        <h1>{title}</h1>
        <ul className="points">{points.map((p) => <li key={p}>{p}</li>)}</ul>
        {tools.length > 0 && (
          <div className="tools">
            <small>Swiggy MCP tools on this screen</small>
            <div className="row">{tools.map((t) => <code key={t}>{t}</code>)}</div>
          </div>
        )}
        {simulated && (
          <div className="tools sim">
            <small>Simulated in the prototype</small>
            <div className="row">{simulated.map((t) => <code key={t}>{t}</code>)}</div>
          </div>
        )}
      </div>
      <div className="phone-wrap"><Phone time={time}>{children}</Phone></div>
    </section>
  );
}

// A food emoji for a dish name, so deal cards have a visual without hotlinking images.
const FOOD = [
  [/biryani|pulao/i, "🍛"], [/momo|dumpling/i, "🥟"], [/roll|wrap|kathi|frankie|shawarma/i, "🌯"],
  [/pizza/i, "🍕"], [/burger/i, "🍔"], [/noodle|chowmein|hakka|ramen/i, "🍜"], [/fried rice|rice bowl|rice/i, "🍚"],
  [/paratha|roti|naan|kulcha/i, "🫓"], [/dosa|idli|uttapam|vada/i, "🥞"], [/thali|meal|combo/i, "🍱"],
  [/chicken|kebab|tikka|wings/i, "🍗"], [/egg|ande|omelette/i, "🍳"], [/paneer|tikki|chaap/i, "🧆"],
  [/sandwich|sub/i, "🥪"], [/pasta/i, "🍝"], [/fries/i, "🍟"], [/curry|masala|dal|chole|rajma/i, "🥘"],
];
export const foodEmoji = (name = "") => FOOD.find(([re]) => re.test(name))?.[1] || "🍽️";
