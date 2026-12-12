import { useEffect, useState } from "react";
import { api, rupee } from "../api.js";
import Stage, { foodEmoji } from "./Stage.jsx";

export default function CartScreen({ deal, onBack, onPaid }) {
  const [cart, setCart] = useState(null);
  const [err, setErr] = useState("");
  const [name, setName] = useState("Ananya");
  const [room, setRoom] = useState("C-214");
  const [paying, setPaying] = useState(false);
  const [coupons, setCoupons] = useState(null);

  useEffect(() => {
    if (!deal) return;
    api.cart(deal.restaurant, deal.item).then(setCart).catch((e) => setErr(e.message));
    api.coupons(deal.restaurant.id).then(setCoupons).catch(() => setCoupons({ coupons: [] }));
  }, [deal]);

  if (!deal) return <section><p className="muted">Pick a deal from the pool first.</p><button className="btn" onClick={onBack}>← Back to pool</button></section>;

  const p = cart?.pricing;
  const toPay = p ? p.to_pay - (p.delivery_charge || 0) : null;

  const pay = async () => {
    setPaying(true);
    const r = await api.joinPool({ day: deal.day, name, room, restaurant: deal.restaurant, item: deal.item, toPay });
    onPaid({ ...r.order, pool: r.pool, restaurantName: deal.restaurant.name });
  };

  return (
    <Stage
      kicker="Step 4 · Student · 5:41 pm"
      title="A real Swiggy cart, without the delivery fee"
      points={[
        "The cart is built on Swiggy itself, so prices, taxes and offers are the real ones.",
        "Delivery drops to ₹0 because this order shares a trip with the rest of the hostel.",
        "Each student pays only for their own food. Others in the pool see a count, never names.",
      ]}
      tools={["update_food_cart", "fetch_food_coupons"]}
      simulated={["payment", "order placement (never called)"]}
      time="5:41"
    >
        <button className="link" onClick={onBack}>← Pool</button>
        <h2>Your cart</h2>
        <div className="row between">
          <span className="muted">{deal.restaurant.name}</span>
          {cart && <span className={`badge ${cart.source === "swiggy-mcp" ? "live" : "mock"}`}>{cart.source === "swiggy-mcp" ? "Real Swiggy cart" : "Mock cart"}</span>}
        </div>
        <div className="cart-item">
          <span className={`food ${deal.item.isVeg ? "v" : "nv"}`} aria-hidden="true">
            {foodEmoji(deal.item.name)}<span className={`veg ${deal.item.isVeg ? "v" : "nv"}`} />
          </span>
          <span className="grow"><b>{deal.item.name}</b><br /><small className="muted">Qty 1</small></span>
          <span className="price">{rupee(deal.item.price)}</span>
        </div>

        {err && <p className="error">{err}</p>}
        {!cart && !err && <p className="muted">Building your cart on Swiggy…</p>}
        {p && (
          <table className="bill">
            <tbody>
              <tr><td>Item total</td><td>{rupee(p.item_total)}</td></tr>
              <tr><td>Delivery fee</td><td><s>{rupee(p.delivery_charge)}</s> <b className="good">₹0 pool</b></td></tr>
              <tr><td>Taxes & charges</td><td>{rupee(p.taxes_and_charges)}</td></tr>
              <tr className="total"><td>To pay</td><td>{rupee(toPay)}</td></tr>
            </tbody>
          </table>
        )}
        {p?.delivery_charge > 0 && <div className="saving">🎉 You save {rupee(p.delivery_charge)} on delivery by joining the pool</div>}
        {cart?.note && <p className="warn">{cart.note}</p>}

        {coupons?.coupons?.length > 0 && (
          <div className="coupons">
            <div className="row between">
              <b>Offers at this restaurant</b>
              <span className={`badge ${coupons.source === "swiggy-mcp" ? "live" : "mock"}`}>{coupons.source === "swiggy-mcp" ? "Live coupons" : "Mock"}</span>
            </div>
            {coupons.coupons.map((c) => (
              <div key={c.code + c.title} className="coupon">
                {c.code && <code>{c.code}</code>} <span>{c.title}</span>
              </div>
            ))}
            <p className="muted tiny">Stacks with free pool delivery. A pilot could add a campus-only pool coupon here.</p>
          </div>
        )}

        <div className="field-row">
          <label className="field">Name on bag<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field">Room<input value={room} onChange={(e) => setRoom(e.target.value)} /></label>
        </div>
        <p className="muted tiny">Other pool members see only the count, never your name. You pay only for your own cart.</p>
        <button className="btn full" disabled={!p || paying} onClick={pay}>
          {paying ? "Joining…" : `Pay ${rupee(toPay)} & join pool`}
        </button>
        <p className="muted tiny center">Prototype: payment is simulated and no order is sent to the restaurant.</p>
    </Stage>
  );
}
