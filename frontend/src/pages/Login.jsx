import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authImage } from "../lib/images";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === "admin" ? "/admin" : user.role === "owner" ? "/owner" : "/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-side">
        <img src={authImage} alt="" />
        <div className="overlay">
          <span className="brand-urdu" style={{ color: "var(--gold-soft)" }}>سفر</span>
          <h2 className="mt-2" style={{ maxWidth: 380 }}>
            Welcome back to <em style={{ color: "var(--gold-soft)" }}>the road</em>.
          </h2>
          <p style={{ color: "rgba(255,255,255,0.7)", maxWidth: 380 }}>
            Your bookings, your wishlist, your journey — exactly where you left them.
          </p>
        </div>
      </aside>

      <div className="auth-form-wrap">
        <div className="auth-form">
          <div className="section-eyebrow mb-3">Sign in</div>
          <h1 className="mb-4" style={{ fontSize: "2.1rem" }}>Welcome back</h1>

          {params.get("expired") && (
            <div className="alert alert-warning py-2 small">Your session expired. Please sign in again.</div>
          )}
          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={submit}>
            <div className="mb-3">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="mb-4">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <button className="btn btn-brand w-100" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="rule" style={{ margin: "2rem 0" }} />
          <p className="small text-muted mb-0">
            No account yet? <Link to="/register" className="text-brand">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
