import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authImage } from "../lib/images";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "tourist",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await register(form);
      navigate(user.role === "owner" ? "/owner" : "/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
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
            Begin your <em style={{ color: "var(--gold-soft)" }}>safar</em>.
          </h2>
          <p style={{ color: "rgba(255,255,255,0.7)", maxWidth: 380 }}>
            Travelling or hosting — one account opens the whole collection.
          </p>
        </div>
      </aside>

      <div className="auth-form-wrap">
        <div className="auth-form" style={{ maxWidth: 430 }}>
          <div className="section-eyebrow mb-3">Create account</div>
          <h1 className="mb-4" style={{ fontSize: "2.1rem" }}>Join SafarStay</h1>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={submit}>
            <div className="mb-3">
              <label className="form-label">Full name</label>
              <input
                className="form-control"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="row g-3">
              <div className="col-12 col-sm-7 mb-1">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="col-12 col-sm-5 mb-1">
                <label className="form-label">Phone</label>
                <input
                  className="form-control"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="mb-3 mt-2">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <div className="form-text small text-muted">
                At least 8 characters, with an uppercase letter, a lowercase letter and a number.
              </div>
            </div>
            <div className="mb-4">
              <label className="form-label">I am joining as</label>
              <select
                className="form-select"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="tourist">Traveller</option>
                <option value="owner">Hotel owner</option>
              </select>
            </div>
            <button className="btn btn-brand w-100" disabled={busy}>
              {busy ? "Creating account…" : "Create account"}
            </button>
          </form>

          <div className="rule" style={{ margin: "2rem 0" }} />
          <p className="small text-muted mb-0">
            Already registered? <Link to="/login" className="text-brand">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
