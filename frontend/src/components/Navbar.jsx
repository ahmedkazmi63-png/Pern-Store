import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../store/storeSlice";

export default function Navbar() {
  const { user, cart } = useSelector((state) => state.store);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cartCount = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <nav style={{ display: "flex", gap: 16, padding: 12, borderBottom: "1px solid #ccc", alignItems: "center" }}>
      <strong>Product.mania</strong>
      <Link to="/">Home</Link>
      <Link to="/about">About</Link>
      <Link to="/products">Products</Link>
      <Link to="/dashboard">Dashboard</Link>
      <Link to="/cart">Cart ({cartCount})</Link>
      <Link to="/orders">Orders</Link>
      <span style={{ marginLeft: "auto" }}>
        {user ? (
          <>
            <span>Hi, {user.name} </span>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <Link to="/login">Login</Link>
        )}
      </span>
    </nav>
  );
}