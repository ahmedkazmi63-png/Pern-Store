import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { fetchCart, fetchOrders } from "../store/storeSlice";

export default function Dashboard() {
  const dispatch = useDispatch();
  const { user, cart, orders } = useSelector((s) => s.store);

  useEffect(() => {
    dispatch(fetchCart());
    dispatch(fetchOrders());
  }, [dispatch]);

  return (
    <div style={{ padding: 20 }}>
      <h2>Customer Dashboard</h2>
      <p>Logged in as: <strong>{user?.name}</strong> ({user?.email})</p>
      <p>Items in Cart: {cart.reduce((s, i) => s + i.quantity, 0)}</p>
      <p>Total Orders Placed: {orders.length}</p>
      <div style={{ display: "flex", gap: 12 }}>
        <Link to="/products">Browse Products</Link>
        <Link to="/cart">Go to Cart</Link>
        <Link to="/orders">View Orders</Link>
      </div>
    </div>
  );
}