import { useEffect, useState } from "react";
import { api } from "../api.js";
import Stage from "./Stage.jsx";
import { EmptyStep } from "../ui.jsx";

const STAGES = [
  { t: "Pool closed", d: (o) => `${o.pool.count} orders · ${o.pool.trips} batched trips instead of ${o.pool.count}` },
  { t: "Restaurant preparing", d: (o) => `${o.restaurantName} cooks the whole batch for the ${o.pool.dropLabel} slot` },
  { t: "Rider picked up the batch", d: () => "One pickup, one drop" },
  { t: "At the gate", d: (o) => `Your food is at ${o.pool.gate}, bag #${o.bag}` },
];

export default function GateScreen({ order, onBack, onRider }) {
  const [stage, setStage] = useState(0);
  const [rated, setRated] = useState(null);
  const [learned, setLearned] = useState(null);
  const dish = order?.pool?.worstDish || order?.pool?.menu?.[0];
  const rate = async (vote) => {
    setRated(vote);
    try { setLearned(await api.rate(dish, vote)); } catch { setLearned(null); }
  };

  useEffect(() => {
    if (!order) return;
    setStage(0);
    const t = setInterval(() => setStage((s) => Math.min(STAGES.length - 1, s + 1)), 2500);
    return () => clearInterval(t);
  }, [order]);

  if (!order) return <EmptyStep title="Pay in the cart first" text="This screen follows one student's order from the pool to the gate. Pay for a deal in the cart to see it." action="← Go to the cart" onAction={onBack} />;
  const arrived = stage === STAGES.length - 1;

  return (
    <Stage
      step={5} who="student" when={arrived ? "8:32 pm" : "8:05 pm"}
      title={`One drop at ${order.pool.gate}, not ${order.pool.count} riders at the gate`}
      lead="The order tracker plays out the evening in a few seconds."
      points={[
        `The pool closed with ${order.pool.count} orders, which go out as ${order.pool.trips} batched trips.`,
        "Restaurants knew the slot a day ahead, so they cook to it and food arrives together and hot.",
        "Students show an OTP at the gate. Next morning, one tap rates the mess dish, and next week's Skip Score learns from it.",
      ]}
      simulated={["batch dispatch", "gate handover & OTP", "other pool members"]}
      time={arrived ? "8:32" : "8:05"}
    >
        <h2>{arrived ? `${order.pool.dropLabel} · your food is here` : "Your pool order"}</h2>
        <p className="muted">{order.item} · {order.restaurantName}</p>

        <ol className="timeline">
          {STAGES.map((s, i) => (
            <li key={s.t} className={i <= stage ? "done" : ""}>
              <b>{s.t}</b><small>{s.d(order)}</small>
            </li>
          ))}
        </ol>

        <div className={`otp ${arrived ? "ready" : ""}`}>
          <small>Pickup OTP at {order.pool.gate}</small>
          <strong>{order.otp}</strong>
          <small>Bag #{order.bag} · {order.name} · {order.room}</small>
        </div>

        {arrived && (
          <div className="rate">
            <b>Next morning</b>
            <p>How was yesterday's mess dinner ({dish})?</p>
            <div className="row">
              <button className={`chip ${rated === "up" ? "on" : ""}`} disabled={!!rated} onClick={() => rate("up")}>👍</button>
              <button className={`chip ${rated === "down" ? "on" : ""}`} disabled={!!rated} onClick={() => rate("down")}>👎</button>
            </div>
            {learned && (
              <p className="muted tiny">
                Thanks. "{dish}" skip rating: {learned.before} → {learned.after} ({learned.up} 👍 · {learned.down} 👎 so far).
                Next week's Skip Score uses this.
              </p>
            )}
          </div>
        )}
        <button className="link" onClick={onRider}>See the delivery partner's side →</button>
    </Stage>
  );
}
