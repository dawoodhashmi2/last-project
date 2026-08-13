import { useEffect, useState } from "react";
import api from "../api/axios";
import Loader, { SkeletonRows } from "../components/Loader";
import EmptyState from "../components/EmptyState";
import StatusBadge from "../components/StatusBadge";
import { money, formatDate } from "../lib/images";

const emptyHotel = {
  name: "",
  city: "",
  address: "",
  description: "",
  pricePerNight: "",
  image: "",
  amenities: "",
};

export default function OwnerDashboard() {
  const [tab, setTab] = useState("hotels");
  const [hotels, setHotels] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [selectedHotel, setSelectedHotel] = useState("");
  const [hotelForm, setHotelForm] = useState(emptyHotel);
  const [editingId, setEditingId] = useState(null);
  const [roomForm, setRoomForm] = useState({ roomNumber: "", type: "Single", price: "", capacity: 2 });
  const [message, setMessage] = useState("");

  const loadHotels = () =>
    api.get("/hotels/owner/my").then((res) => {
      setHotels(res.data);
      if (!selectedHotel && res.data[0]) setSelectedHotel(res.data[0]._id);
    });
  const loadBookings = () => api.get("/bookings/owner").then((res) => setBookings(res.data));

  useEffect(() => {
    loadHotels().catch(() => setHotels([]));
    loadBookings().catch(() => setBookings([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedHotel) return setRooms([]);
    setRoomsLoading(true);
    api
      .get("/rooms", { params: { hotel: selectedHotel } })
      .then((res) => setRooms(res.data))
      .catch(() => setRooms([]))
      .finally(() => setRoomsLoading(false));
  }, [selectedHotel]);

  const saveHotel = async (e) => {
    e.preventDefault();
    const payload = {
      ...hotelForm,
      pricePerNight: Number(hotelForm.pricePerNight) || 0,
      amenities: hotelForm.amenities
        ? String(hotelForm.amenities).split(",").map((a) => a.trim()).filter(Boolean)
        : [],
    };
    try {
      if (editingId) await api.put(`/hotels/${editingId}`, payload);
      else await api.post("/hotels", payload);
      setHotelForm(emptyHotel);
      setEditingId(null);
      setMessage(editingId ? "Hotel updated" : "Hotel added (waiting for admin verification)");
      loadHotels();
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not save hotel");
    }
  };

  const editHotel = (h) => {
    setEditingId(h._id);
    setHotelForm({
      name: h.name,
      city: h.city,
      address: h.address || "",
      description: h.description || "",
      pricePerNight: h.pricePerNight,
      image: h.image || "",
      amenities: (h.amenities || []).join(", "),
    });
    setTab("hotels");
  };

  const deleteHotel = async (id) => {
    await api.delete(`/hotels/${id}`);
    loadHotels();
  };

  const addRoom = async (e) => {
    e.preventDefault();
    try {
      await api.post("/rooms", {
        ...roomForm,
        hotel: selectedHotel,
        price: Number(roomForm.price) || 0,
        capacity: Number(roomForm.capacity) || 1,
      });
      setRoomForm({ roomNumber: "", type: "Single", price: "", capacity: 2 });
      const res = await api.get("/rooms", { params: { hotel: selectedHotel } });
      setRooms(res.data);
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not add room");
    }
  };

  const deleteRoom = async (id) => {
    await api.delete(`/rooms/${id}`);
    setRooms(rooms.filter((r) => r._id !== id));
  };

  const setStatus = async (id, status) => {
    await api.patch(`/bookings/${id}/status`, { status });
    loadBookings();
  };

  if (!hotels) return <Loader />;

  const revenue = bookings
    .filter((b) => ["confirmed", "completed"].includes(b.status))
    .reduce((s, b) => s + b.totalPrice, 0);

  return (
    <div className="container py-4">
      <div className="page-head">
        <div className="section-eyebrow mb-1">Owner</div>
        <h1 className="section-title">Hotel Owner Panel</h1>
        <p className="section-lede mt-2">Manage your properties, rooms and incoming reservations.</p>
      </div>

      {message && <div className="alert alert-info py-2">{message}</div>}

      <div className="row g-3 mb-4">
        {[
          { l: "My Hotels", v: hotels.length },
          { l: "Rooms (selected hotel)", v: rooms.length },
          { l: "Bookings", v: bookings.length },
          { l: "Revenue", v: money(revenue) },
        ].map((s) => (
          <div className="col-6 col-md-3" key={s.l}>
            <div className="card stat-card">
              <h3 className="price-mono">{s.v}</h3>
              <div className="label">{s.l}</div>
            </div>
          </div>
        ))}
      </div>

      <ul className="nav nav-pills mb-4">
        {["hotels", "rooms", "bookings"].map((t) => (
          <li className="nav-item" key={t}>
            <button className={`nav-link ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          </li>
        ))}
      </ul>

      {tab === "hotels" && (
        <>
          <form className="card p-4 mb-4" onSubmit={saveHotel}>
            <h2 className="h6 display-serif mb-3">{editingId ? "Edit hotel" : "Add new hotel"}</h2>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label">Hotel name</label>
                <input className="form-control" placeholder="Hotel name" required value={hotelForm.name} onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })} />
              </div>
              <div className="col-md-3">
                <label className="form-label">City</label>
                <input className="form-control" placeholder="City" required value={hotelForm.city} onChange={(e) => setHotelForm({ ...hotelForm, city: e.target.value })} />
              </div>
              <div className="col-md-3">
                <label className="form-label">Price per night</label>
                <input className="form-control" type="number" placeholder="Price per night" required value={hotelForm.pricePerNight} onChange={(e) => setHotelForm({ ...hotelForm, pricePerNight: e.target.value })} />
              </div>
              <div className="col-md-2 d-flex align-items-end">
                <button className="btn btn-brand w-100">{editingId ? "Update" : "Add"}</button>
              </div>
              <div className="col-md-6">
                <label className="form-label">Address</label>
                <input className="form-control" placeholder="Address" value={hotelForm.address} onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Image URL</label>
                <input className="form-control" placeholder="Image URL" value={hotelForm.image} onChange={(e) => setHotelForm({ ...hotelForm, image: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Amenities</label>
                <input className="form-control" placeholder="Amenities (comma separated)" value={hotelForm.amenities} onChange={(e) => setHotelForm({ ...hotelForm, amenities: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Description</label>
                <input className="form-control" placeholder="Description" value={hotelForm.description} onChange={(e) => setHotelForm({ ...hotelForm, description: e.target.value })} />
              </div>
            </div>
          </form>

          <div className="card p-3">
            {hotels.length === 0 ? (
              <EmptyState title="No hotels yet" message="Add your first property using the form above." />
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>City</th>
                      <th>Price</th>
                      <th>Verified</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {hotels.map((h) => (
                      <tr key={h._id}>
                        <td>{h.name}</td>
                        <td>{h.city}</td>
                        <td className="price-mono">{money(h.pricePerNight)}</td>
                        <td>
                          <StatusBadge status={h.isVerified ? "verified" : "pending"} />
                        </td>
                        <td className="d-flex gap-2">
                          <button className="btn btn-sm btn-outline-secondary" onClick={() => editHotel(h)}>Edit</button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => deleteHotel(h._id)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {tab === "rooms" && (
        <>
          <div className="card p-4 mb-3">
            <label className="form-label">Select hotel</label>
            <select className="form-select" value={selectedHotel} onChange={(e) => setSelectedHotel(e.target.value)}>
              <option value="">-- choose --</option>
              {hotels.map((h) => (
                <option key={h._id} value={h._id}>{h.name}</option>
              ))}
            </select>
          </div>
          {selectedHotel && (
            <>
              <form className="card p-4 mb-3" onSubmit={addRoom}>
                <div className="row g-3">
                  <div className="col-md-3">
                    <label className="form-label">Room number</label>
                    <input className="form-control" placeholder="Room number" required value={roomForm.roomNumber} onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={roomForm.type} onChange={(e) => setRoomForm({ ...roomForm, type: e.target.value })}>
                      {["Single", "Double", "Deluxe", "Suite"].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-2">
                    <label className="form-label">Price</label>
                    <input className="form-control" type="number" placeholder="Price" required value={roomForm.price} onChange={(e) => setRoomForm({ ...roomForm, price: e.target.value })} />
                  </div>
                  <div className="col-md-2">
                    <label className="form-label">Capacity</label>
                    <input className="form-control" type="number" placeholder="Capacity" value={roomForm.capacity} onChange={(e) => setRoomForm({ ...roomForm, capacity: e.target.value })} />
                  </div>
                  <div className="col-md-2 d-flex align-items-end">
                    <button className="btn btn-brand w-100">Add room</button>
                  </div>
                </div>
              </form>
              <div className="card p-3">
                {roomsLoading ? (
                  <SkeletonRows rows={3} />
                ) : rooms.length === 0 ? (
                  <EmptyState title="No rooms yet" message="Add a room to this hotel using the form above." />
                ) : (
                  <table className="table table-hover align-middle mb-0">
                    <thead>
                      <tr><th>Room</th><th>Type</th><th>Price</th><th>Capacity</th><th></th></tr>
                    </thead>
                    <tbody>
                      {rooms.map((r) => (
                        <tr key={r._id}>
                          <td>{r.roomNumber}</td>
                          <td>{r.type}</td>
                          <td className="price-mono">{money(r.price)}</td>
                          <td>{r.capacity}</td>
                          <td><button className="btn btn-sm btn-outline-danger" onClick={() => deleteRoom(r._id)}>Delete</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </>
      )}

      {tab === "bookings" && (
        <div className="card p-3">
          {bookings.length === 0 ? (
            <EmptyState title="No bookings yet" message="Reservations for your hotels will appear here." />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr><th>Tourist</th><th>Hotel</th><th>Room</th><th>Dates</th><th>Total</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td>{b.tourist?.name}</td>
                      <td>{b.hotel?.name}</td>
                      <td>{b.room?.roomNumber}</td>
                      <td className="small">
                        {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                      </td>
                      <td className="price-mono">{money(b.totalPrice)}</td>
                      <td><StatusBadge status={b.status} /></td>
                      <td className="d-flex gap-2">
                        <button className="btn btn-sm btn-success" onClick={() => setStatus(b._id, "confirmed")}>Accept</button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => setStatus(b._id, "rejected")}>Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
