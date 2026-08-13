import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import Loader from "../components/Loader";
import { money, nights as nightsBetween } from "../lib/images";

export default function BookingForm() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [form, setForm] = useState({ checkIn: "", checkOut: "", guests: 1 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get(`/rooms/${roomId}`)
      .then((res) => setRoom(res.data))
      .catch(() => setRoom(false));
  }, [roomId]);

  const nights =
    form.checkIn && form.checkOut
      ? Math.max(
          0,
          Math.ceil((new Date(form.checkOut) - new Date(form.checkIn)) / (1000 * 60 * 60 * 24))
        )
      : 0;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/bookings", { room: roomId, ...form, guests: Number(form.guests) });
      navigate("/bookings");
    } catch (err) {
      setError(err.response?.data?.message || "Booking failed");
    } finally {
      setBusy(false);
    }
  };

  if (room === null) return <Loader />;
  if (room === false) return <div className="container py-5">Room not found.</div>;

  const total = nights * room.price;

  return (
    <div className="container py-5">
      <div className="section-eyebrow mb-1">Reservation</div>
      <h1 className="section-title mb-4">Book Room {room.roomNumber}</h1>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card p-4">
            <p className="text-muted mb-3">
              {room.hotel?.name} — {room.type} — <span className="price-mono">{money(room.price)}</span> / night
            </p>
            {error && <div className="alert alert-danger py-2">{error}</div>}
            <form onSubmit={submit}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Check-in</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={form.checkIn}
                    onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Check-out</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={form.checkOut}
                    onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Guests</label>
                  <input
                    type="number"
                    min="1"
                    max={room.capacity}
                    className="form-control"
                    value={form.guests}
                    onChange={(e) => setForm({ ...form, guests: e.target.value })}
                  />
                </div>
              </div>
              <button className="btn btn-brand w-100 mt-4" disabled={busy}>
                {busy ? "Booking..." : "Confirm Booking"}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="sticky-rail">
            <div className="card card-elevated p-4">
              <div className="section-eyebrow mb-3">Summary</div>
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-muted">Room</span>
                <span>{room.type} · #{room.roomNumber}</span>
              </div>
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-muted">Rate</span>
                <span className="price-mono">{money(room.price)} / night</span>
              </div>
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-muted">Nights</span>
                <span className="price-mono">{nights}</span>
              </div>
              <div className="hairline my-3" />
              <div className="d-flex justify-content-between align-items-center">
                <span className="section-eyebrow" style={{ fontSize: "0.62rem" }}>Total</span>
                <span className="price-mono" style={{ fontSize: "1.4rem" }}>{money(total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
