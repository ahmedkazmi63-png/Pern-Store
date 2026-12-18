import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { fetchCart, loginUser, registerUser } from "../store/storeSlice";

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { error, status } = useSelector((state) => state.store);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from || "/dashboard";

  const handleSubmit = async (e) => {
    e.preventDefault();
    const action = isRegister
      ? await dispatch(registerUser({ name, email, password }))
      : await dispatch(loginUser({ email, password }));

    if (action.meta.requestStatus === "fulfilled") {
      await dispatch(fetchCart());
      navigate(destination, { replace: true });
    }
  };

  return (
    <div style={{ padding: 20, maxWidth: 380 }}>
      <h2>{isRegister ? "Register" : "Login"}</h2>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {isRegister && (
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        )}
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit">{isRegister ? "Create Account" : "Login"}</button>
      </form>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {status === "loading" && <p>Please wait...</p>}
      <button style={{ marginTop: 12 }} onClick={() => setIsRegister((prev) => !prev)}>
        {isRegister ? "Already have an account? Login" : "Need an account? Register"}
      </button>
    </div>
  );
}