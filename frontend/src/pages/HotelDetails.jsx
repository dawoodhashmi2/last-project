import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import Loader from "../components/Loader";
import Rating from "../components/Rating";
import StatusBadge from "../components/StatusBadge";
import { IconPin, IconCheck } from "../components/Icons";
import { galleryImages, money } from "../lib/images";
import { useAuth } from "../context/AuthContext";

export default function HotelDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({ rating: 5, comment: "" });
  const [message, setMessage] = useState("");

  const loadReviews = () => {
    api.get("/reviews", { params: { hotel: id } }).then((res) => setReviews(res.data)).catch(() => {});
  };

  useEffect(() => {
    api.get(`/hotels/${id}`).then((res) => setData(res.data)).catch(() => setData(false));
    loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const addReview = async (e) => {
    e.preventDefault();
    try {
      await api.post("/reviews", { hotel: id, rating: Number(form.rating), comment: form.comment });
      setForm({ rating: 5, comment: "" });
      setMessage("Review added");
      loadReviews();
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not add review");
    }
  };

  if (data === null) return <Loader />;
  if (data === false) return <div className="container py-5">Hotel not found.</div>;

  const { hotel, rooms } = data;
  const gallery = galleryImages(hotel, 5);
  const cheapest = rooms && rooms.length ? Math.min(...rooms.map((r) => r.price)) : hotel.pricePerNight;

  return (
    <div className="container py-4">
      {/* Gallery */}
      <div className="gallery-grid mb-4">
        <div className="g-item g-main">
          <img src={gallery[0]} alt={hotel.name} />
        </div>
        {gallery.slice(1, 5).map((src, i) => (
          <div className="g-item g-side" key={i}>
            <img src={src} alt={`${hotel.name} view ${i + 2}`} />
          </div>
        ))}
      </div>

      <div className="row g-5">
        <div className="col-lg-8">
          {/* Title block */}
          <div className="section-eyebrow mb-2">{hotel.city}</div>
          <h1 className="section-title mb-2">{hotel.name}</h1>
          <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
            <Rating value={hotel.rating || 0} showValue />
            <span className="small text-muted d-inline-flex align-items-center gap-1">
              <IconPin size={14} /> {hotel.address || hotel.city}
            </span>
          </div>

          {(hotel.amenities || []).length > 0 && (
            <div className="d-flex flex-wrap gap-2 mb-4">
              {hotel.amenities.map((a) => (
                <span
                  key={a}
                  className="d-inline-flex align-items-center gap-2 small"
                  style={{
                    border: "1px solid var(--line)",
                    borderRadius: 999,
                    padding: "0.4rem 0.85rem",
                    color: "var(--ink-soft)",
                  }}
                >
                  <IconCheck size={13} className="text-brand" /> {a}
                </span>
              ))}
            </div>
          )}

          <p className="section-lede" style={{ maxWidth: "62ch", color: "var(--ink-soft)" }}>
            {hotel.description}
          </p>

          <div className="rule" />

          {/* Rooms */}
          <div className="section-eyebrow mb-1">Choose a room</div>
          <h2 className="h4 mb-3">Available Rooms</h2>
          {rooms.length === 0 && <p className="text-muted">No rooms added yet.</p>}
          <div>
            {rooms.map((r) => (
              <div className="room-row d-flex flex-wrap align-items-center justify-content-between gap-3" key={r._id}>
                <div>
                  <h3 className="h6 mb-1">Room {r.roomNumber} — {r.type}</h3>
                  <p className="small text-muted mb-0">Capacity: {r.capacity} guests</p>
                </div>
                <div className="d-flex align-items-center gap-3">
                  <StatusBadge status={r.isAvailable ? "available" : "blocked"} />
                  <div className="price-mono">{money(r.price)}<span className="text-muted small"> / night</span></div>
                  <button
                    className="btn btn-brand btn-sm"
                    disabled={!r.isAvailable}
                    onClick={() => (user ? navigate(`/book/${r._id}`) : navigate("/login"))}
                  >
                    {r.isAvailable ? "Reserve" : "Unavailable"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rule" />

          {/* Reviews */}
          <div className="section-eyebrow mb-1">Guest voices</div>
          <h2 className="h4 mb-3">Reviews</h2>
          {message && <div className="alert alert-info py-2">{message}</div>}
          {user && (
            <form className="card p-3 mb-4" onSubmit={addReview}>
              <div className="row g-2">
                <div className="col-md-2">
                  <select
                    className="form-select"
                    value={form.rating}
                    onChange={(e) => setForm({ ...form, rating: e.target.value })}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} ★</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-8">
                  <input
                    className="form-control"
                    placeholder="Write your review"
                    value={form.comment}
                    onChange={(e) => setForm({ ...form, comment: e.target.value })}
                  />
                </div>
                <div className="col-md-2 d-grid">
                  <button className="btn btn-brand">Submit</button>
                </div>
              </div>
            </form>
          )}
          {reviews.length === 0 ? (
            <p className="text-muted">No reviews yet.</p>
          ) : (
            reviews.map((r) => (
              <div className="py-3" style={{ borderBottom: "1px solid var(--line-soft)" }} key={r._id}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <strong>{r.user?.name || "User"}</strong>
                  <Rating value={r.rating} showValue={false} size={12} />
                </div>
                <p className="mb-0 text-muted small">{r.comment}</p>
              </div>
            ))
          )}
        </div>

        {/* Sticky reserve card */}
        <div className="col-lg-4">
          <div className="sticky-rail">
            <div className="card card-elevated p-4">
              <div className="section-eyebrow mb-1">From</div>
              <div className="price-mono" style={{ fontSize: "1.9rem" }}>
                {money(cheapest)}<span className="text-muted small"> / night</span>
              </div>
              <p className="small text-muted mt-2 mb-3">
                Choose from {rooms.length} room type{rooms.length === 1 ? "" : "s"} at {hotel.name}.
              </p>
              <button
                className="btn btn-brand w-100"
                disabled={!rooms.length}
                onClick={() => {
                  const first = rooms.find((r) => r.isAvailable) || rooms[0];
                  if (!first) return;
                  user ? navigate(`/book/${first._id}`) : navigate("/login");
                }}
              >
                Reserve now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
