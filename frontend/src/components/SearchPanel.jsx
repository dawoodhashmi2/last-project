import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { IconSearch } from "./Icons";

// Maps 1:1 onto the existing /api/hotels query params via the /hotels route.
export default function SearchPanel({ initial = {}, onSearch }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    city: initial.city || "",
    minPrice: initial.minPrice || "",
    maxPrice: initial.maxPrice || "",
  });

  const submit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    if (onSearch) onSearch(form);
    else navigate(`/hotels?${params.toString()}`);
  };

  return (
    <form className="search-panel" onSubmit={submit}>
      <div className="row g-3 align-items-end">
        <div className="col-12 col-md-5">
          <label className="form-label">Destination</label>
          <input
            className="form-control"
            placeholder="Hunza, Lahore, Karachi…"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
        </div>
        <div className="col-6 col-md-2">
          <label className="form-label">Min / night</label>
          <input
            type="number" min="0" className="form-control" placeholder="0"
            value={form.minPrice}
            onChange={(e) => setForm({ ...form, minPrice: e.target.value })}
          />
        </div>
        <div className="col-6 col-md-2">
          <label className="form-label">Max / night</label>
          <input
            type="number" min="0" className="form-control" placeholder="50000"
            value={form.maxPrice}
            onChange={(e) => setForm({ ...form, maxPrice: e.target.value })}
          />
        </div>
        <div className="col-12 col-md-3">
          <button className="btn btn-brand w-100 d-inline-flex align-items-center justify-content-center gap-2">
            <IconSearch size={15} /> Search
          </button>
        </div>
      </div>
    </form>
  );
}
