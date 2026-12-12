import { useEffect, useState } from "react";
import { api, rupee } from "../api.js";
import Stage, { foodEmoji } from "./Stage.jsx";
import { Source, EmptyStep } from "../ui.jsx";

export default function CartScreen({ deal, onPickDefault, onBack, onPaid }) {
  const [cart, setCart] = useState(null);
  const [err, setErr] = useState("");
  const [name, setName] = useState("Ananya");
  const [room, setRoom] = useState("C-214");
  const [paying, setPaying] = useState(false);
  const [coupons, setCoupons] = useState(null);

  // Reached from the top nav without picking a deal: use the first pool deal so the screen is never empty.
  const [noDeals, setNoDeals] = useState(false);
  useEffect(() => {
    if (deal) return;
    api.deals(150, "any").then((r) => {
      const d = r.deals?.[0];
      if (d) onPickDefault?.({ ...d, day: "" }); else setNoDeals(true);
    }).catch(() => setNoDeals(true));
  }, [deal]);

  useEffect(() => {
    if (!deal) return;
    api.cart(deal.restaurant, deal.item).then(setCart).catch((e) => setErr(e.message));
    api.coupons(deal.restaurant.id).then(setCoupons).catch(() => setCoupons({ coupons: [] }));
  }, [deal]);

  if (!deal) return noDeals
    ? <EmptyStep title="Pick a deal first" text="The cart is built from a deal chosen in the hostel pool." action="← Go to the pool" onAction={onBack} />
    : <p className="muted"><span className="spinner" /> Loading a deal from the pool…</p>;

  const p = cart?.pricing;
  const toPay = p ? p.to_pay - (p.delivery_charge || 0) : null;

  const pay = async () => {
    setPaying(true);
    const r = await api.joinPool({ day: deal.day, name, room, restaurant: deal.restaurant, item: deal.item, toPay });
    onPaid({ ...r.order, pool: r.pool, restaurantName: deal.restaurant.name });
  };

  return (
    <Stage
      step={4} who="student" when="5:41 pm"
      title="A real Swiggy cart, without the delivery fee"
      lead="The student picked a deal. The cart is built on Swiggy itself, then the pool removes the delivery fee."
      points={[
        "Prices, taxes and offers come from Swiggy's own cart, not from us.",
        "Delivery drops to ₹0 because this order shares a rider with the rest of the hostel.",
        "Each student pays only for their own food. Others in the pool see a count, never names.",
      ]}
      tools={["update_food_cart", "fetch_food_coupons"]}
      simulated={["payment", "placing the order (never called)"]}
      time="5:41"
    >
        <button className="link" onClick={onBack}>← Pool</button>
        <h2>Your cart</h2>
        <div className="row between">
          <span className="muted">{deal.restaurant.name}</span>
          {cart && <Source kind={cart.source === "swiggy-mcp" ? "live" : "sample"}>{cart.source === "swiggy-mcp" ? "Real Swiggy cart" : "Sample cart"}</Source>}
        </div>
        <div className="cart-item">
          <span className={`food ${deal.item.isVeg ? "v" : "nv"}`} aria-hidden="true">
            {foodEmoji(deal.item.name)}<span className={`veg ${deal.item.isVeg ? "v" : "nv"}`} />
          </span>
          <span className="grow"><b>{deal.item.name}</b><br /><small className="muted">Qty 1</small></span>
          <span className="price">{rupee(deal.item.price)}</span>
        </div>

        {err && <p className="error">{err}</p>}
        {!cart && !err && <p className="muted"><span className="spinner" /> Building your cart on Swiggy…</p>}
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
        {p?.delivery_charge > 0 && <div className="saving">You save {rupee(p.delivery_charge)} on delivery by joining the pool</div>}
        {cart?.note && <p className="warn">{cart.note}</p>}

        {coupons?.coupons?.length > 0 && (
          <div className="coupons">
            <div className="row between">
              <b>Offers at this restaurant</b>
              <Source kind={coupons.source === "swiggy-mcp" ? "live" : "sample"}>{coupons.source === "swiggy-mcp" ? "Live coupons" : undefined}</Source>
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
        <button className="btn full" disabled={!p || paying} onClick={pay}>
          {paying ? "Joining…" : `Pay ${rupee(toPay)} & join pool`}
        </button>
        <p className="muted tiny center">Prototype: payment is simulated and no order is sent to the restaurant.</p>
    </Stage>
  );
}
