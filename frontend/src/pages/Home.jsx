import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div style={{ padding: 20 }}>
      <h1>Welcome to Product.mania</h1>
      <p>Browse products, search and filter with TanStack Table, manage your cart, and place orders.</p>
      <Link to="/products">Go to Products</Link>
    </div>
  );
}