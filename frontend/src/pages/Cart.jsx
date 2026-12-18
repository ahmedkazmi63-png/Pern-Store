import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  fetchCart,
  placeOrderApi,
  removeCartItemApi,
  updateCartQtyApi,
} from "../store/storeSlice";

export default function Cart() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { cart, error } = useSelector((s) => s.store);
  const [cardLast4, setCardLast4] = useState("4242");
  const [checkoutMsg, setCheckoutMsg] = useState("");

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const total = cart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);

  const handleCheckout = async (e) => {
    e.preventDefault();
    const res = await dispatch(placeOrderApi());
    if (res.meta.requestStatus === "fulfilled") {
      setCheckoutMsg(`Order #${res.payload.id} confirmed (Mock Payment ending ${cardLast4}).`);
      navigate("/orders");
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Your Cart</h2>
      {cart.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <>
          {cart.map((item) => (
            <div key={item.product_id} style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 8 }}>
              <span style={{ minWidth: 180 }}>{item.name}</span>
              <span>${item.price}</span>
              <button onClick={() => dispatch(updateCartQtyApi({ productId: item.product_id, quantity: item.quantity - 1 }))}>-</button>
              <span>{item.quantity}</span>
              <button onClick={() => dispatch(updateCartQtyApi({ productId: item.product_id, quantity: item.quantity + 1 }))}>+</button>
              <button onClick={() => dispatch(removeCartItemApi(item.product_id))}>Remove</button>
            </div>
          ))}
          <h3>Total Bill: ${total.toFixed(2)}</h3>

          <form onSubmit={handleCheckout} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              value={cardLast4}
              onChange={(e) => setCardLast4(e.target.value)}
              maxLength={4}
              placeholder="Mock Card Last 4"
              required
            />
            <button type="submit">Pay & Place Order (Mock)</button>
          </form>
        </>
      )}
      {checkoutMsg && <p style={{ color: "green" }}>{checkoutMsg}</p>}
      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </div>
  );
}