import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { clearLastOrder, fetchOrders } from "../store/storeSlice";

export default function Orders() {
  const dispatch = useDispatch();
  const { orders, lastOrder } = useSelector((s) => s.store);

  useEffect(() => {
    dispatch(fetchOrders());
    return () => dispatch(clearLastOrder());
  }, [dispatch]);

  return (
    <div style={{ padding: 20 }}>
      <h2>Order History</h2>
      {lastOrder && (
        <p style={{ color: "green" }}>
          Order #{lastOrder.id} confirmed — Total: ${Number(lastOrder.total_amount).toFixed(2)} ({lastOrder.payment_status})
        </p>
      )}
      {orders.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        <ul>
          {orders.map((o) => (
            <li key={o.id}>
              Order #{o.id} — ${Number(o.total_amount).toFixed(2)} — {o.payment_status}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}