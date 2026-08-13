import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import HotelCard from "../components/HotelCard";
import { SkeletonCard } from "../components/Loader";
import EmptyState from "../components/EmptyState";
import { IconFilter, IconClose, IconSearch } from "../components/Icons";
import { useAuth } from "../context/AuthContext";

export default function Hotels() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const [hotels, setHotels] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filters, setFilters] = useState({
    search: params.get("search") || "",
    city: params.get("city") || "",
    minPrice: "",
    maxPrice: "",
    rating: "",
  });

  const load = (f) => {
    setLoading(true);
    const query = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ""));
    api
      .get("/hotels", { params: query })
      .then((res) => setHotels(res.data))
      .catch(() => setHotels([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user && user.role === "tourist") {
      api
        .get("/wishlist")
        .then((res) => setWishlist(res.data.map((w) => w.hotel._id)))
        .catch(() => setWishlist([]));
    }
  }, [user]);

  const toggleWishlist = async (hotel) => {
    if (wishlist.includes(hotel._id)) {
      await api.delete(`/wishlist/${hotel._id}`);
      setWishlist(wishlist.filter((id) => id !== hotel._id));
    } else {
      await api.post("/wishlist", { hotel: hotel._id });
      setWishlist([...wishlist, hotel._id]);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    setParams({ search: filters.search, city: filters.city });
    load(filters);
    setDrawerOpen(false);
  };

  const FilterRail = (
    <form onSubmit={submit}>
      <div className="mb-3">
        <label className="form-label">Hotel name</label>
        <input
          className="form-control"
          placeholder="Search by name"
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
      </div>
      <div className="mb-3">
        <label className="form-label">City</label>
        <input
          className="form-control"
          placeholder="Any city"
          value={filters.city}
          onChange={(e) => setFilters({ ...filters, city: e.target.value })}
        />
      </div>
      <div className="mb-3">
        <label className="form-label">Price range / night</label>
        <div className="d-flex gap-2">
          <input
            type="number"
            className="form-control"
            placeholder="Min"
            value={filters.minPrice}
            onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
          />
          <input
            type="number"
            className="form-control"
            placeholder="Max"
            value={filters.maxPrice}
            onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
          />
        </div>
      </div>
      <div className="mb-4">
        <label className="form-label">Rating</label>
        <select
          className="form-select"
          value={filters.rating}
          onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
        >
          <option value="">Any rating</option>
          <option value="3">3+ ★</option>
          <option value="4">4+ ★</option>
          <option value="4.5">4.5+ ★</option>
        </select>
      </div>
      <button className="btn btn-brand w-100 d-inline-flex align-items-center justify-content-center gap-2" type="submit">
        <IconSearch size={15} /> Apply filters
      </button>
    </form>
  );

  return (
    <div className="container py-4">
      <div className="page-head">
        <div className="section-eyebrow mb-1">Search</div>
        <h1 className="section-title">Every stay, one search away</h1>
        <p className="section-lede mt-2 mb-0">
          Refine by destination, budget and rating to find the room that fits your journey.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-lg-3 d-none d-lg-block">
          <div className="sticky-rail">{FilterRail}</div>
        </div>

        <div className="col-lg-9">
          <div className="d-flex align-items-center justify-content-between mb-4">
            <span className="price-mono small text-muted">
              {loading ? "—" : `${hotels.length} ${hotels.length === 1 ? "result" : "results"}`}
            </span>
            <button
              className="btn btn-outline-secondary btn-sm d-lg-none d-inline-flex align-items-center gap-2"
              onClick={() => setDrawerOpen(true)}
            >
              <IconFilter size={14} /> Filters
            </button>
          </div>

          {loading ? (
            <div className="row g-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div className="col-md-6 col-lg-4" key={i}>
                  <SkeletonCard />
                </div>
              ))}
            </div>
          ) : hotels.length === 0 ? (
            <EmptyState
              icon={<IconSearch size={28} />}
              title="No hotels found"
              message="Try widening your price range or searching a different city."
            />
          ) : (
            <div className="row g-4">
              {hotels.map((h) => (
                <div className="col-md-6 col-lg-4" key={h._id}>
                  <HotelCard
                    hotel={h}
                    onWishlist={user && user.role === "tourist" ? toggleWishlist : null}
                    wishlisted={wishlist.includes(h._id)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {drawerOpen && (
        <div
          className="d-lg-none"
          style={{ position: "fixed", inset: 0, zIndex: 1050, background: "rgba(22,24,28,0.5)" }}
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="bg-paper p-4"
            style={{
              position: "absolute", top: 0, right: 0, bottom: 0, width: "min(340px, 88vw)",
              overflowY: "auto", boxShadow: "var(--shadow-lift)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center justify-content-between mb-4">
              <span className="section-eyebrow">Filters</span>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => setDrawerOpen(false)} aria-label="Close filters">
                <IconClose size={14} />
              </button>
            </div>
            {FilterRail}
          </div>
        </div>
      )}
    </div>
  );
}
