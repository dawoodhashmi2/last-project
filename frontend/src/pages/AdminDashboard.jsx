import { useEffect, useState } from "react";
import api from "../api/axios";
import Loader from "../components/Loader";
import EmptyState from "../components/EmptyState";
import StatusBadge from "../components/StatusBadge";
import { money, formatDate } from "../lib/images";

export default function AdminDashboard() {
  const [tab, setTab] = useState("reports");
  const [reports, setReports] = useState(null);
  const [users, setUsers] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [bookings, setBookings] = useState([]);

  const loadAll = () => {
    api.get("/admin/reports").then((r) => setReports(r.data)).catch(() => setReports({}));
    api.get("/admin/users").then((r) => setUsers(r.data)).catch(() => setUsers([]));
    api.get("/admin/hotels").then((r) => setHotels(r.data)).catch(() => setHotels([]));
    api.get("/bookings").then((r) => setBookings(r.data)).catch(() => setBookings([]));
  };

  useEffect(loadAll, []);

  const toggleBlock = async (u) => {
    await api.patch(`/admin/users/${u._id}/block`, { isBlocked: !u.isBlocked });
    loadAll();
  };

  const deleteUser = async (id) => {
    await api.delete(`/admin/users/${id}`);
    loadAll();
  };

  const setHotelStatus = async (h, status) => {
    await api.patch(`/hotels/${h._id}/status`, { status });
    loadAll();
  };

  if (!reports) return <Loader />;

  const stats = [
    { l: "Users", v: reports.users || 0 },
    { l: "Pending hotels", v: reports.pendingHotels || 0 },
    { l: "Hotels", v: reports.hotels || 0 },
    { l: "Rooms", v: reports.rooms || 0 },
    { l: "Bookings", v: reports.bookings || 0 },
    { l: "Reviews", v: reports.reviews || 0 },
    { l: "Revenue", v: money(reports.revenue || 0) },
  ];

  return (
    <div className="container py-4">
      <div className="page-head">
        <div className="section-eyebrow mb-1">Administration</div>
        <h1 className="section-title">Admin Panel</h1>
        <p className="section-lede mt-2">Platform-wide oversight of users, properties and reservations.</p>
      </div>

      <div className="row g-3 mb-4">
        {stats.map((s) => (
          <div className="col-6 col-md-2" key={s.l}>
            <div className="card stat-card">
              <h3 className="price-mono" style={{ fontSize: "1.4rem" }}>{s.v}</h3>
              <div className="label">{s.l}</div>
            </div>
          </div>
        ))}
      </div>

      <ul className="nav nav-pills mb-4">
        {["reports", "users", "hotels", "bookings"].map((t) => (
          <li className="nav-item" key={t}>
            <button className={`nav-link ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          </li>
        ))}
      </ul>

      {tab === "reports" && (
        <div className="card p-4">
          <h2 className="h6 display-serif mb-3">Analytics</h2>
          <ul className="list-group list-group-flush">
            <li className="list-group-item d-flex justify-content-between"><span>Tourists</span><strong className="price-mono">{reports.tourists || 0}</strong></li>
            <li className="list-group-item d-flex justify-content-between"><span>Hotel owners</span><strong className="price-mono">{reports.owners || 0}</strong></li>
            <li className="list-group-item d-flex justify-content-between"><span>Verified hotels</span><strong className="price-mono">{reports.verifiedHotels || 0}</strong></li>
            {Object.entries(reports.bookingsByStatus || {}).map(([k, v]) => (
              <li className="list-group-item d-flex justify-content-between" key={k}>
                <span className="text-capitalize">{k} bookings</span>
                <strong className="price-mono">{v}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "users" && (
        <div className="card p-3">
          {users.length === 0 ? (
            <EmptyState title="No users found" message="Registered users will appear here." />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td>{u.name}</td>
                      <td className="text-muted small">{u.email}</td>
                      <td><span className="badge bg-secondary text-capitalize">{u.role}</span></td>
                      <td><StatusBadge status={u.isBlocked ? "blocked" : "active"} /></td>
                      <td className="d-flex gap-2">
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => toggleBlock(u)}>
                          {u.isBlocked ? "Unblock" : "Block"}
                        </button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => deleteUser(u._id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "hotels" && (
        <div className="card p-3">
          {hotels.length === 0 ? (
            <EmptyState title="No hotels found" message="Submitted properties will appear here." />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead><tr><th>Hotel</th><th>Owner</th><th>City</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {hotels.map((h) => (
                    <tr key={h._id}>
                      <td>{h.name}</td>
                      <td className="small text-muted">{h.owner?.name}</td>
                      <td>{h.city}</td>
                      <td>
                        <StatusBadge status={h.status || (h.isVerified ? "approved" : "pending")} />
                      </td>
                      <td className="d-flex flex-wrap gap-2">
                        <button
                          className="btn btn-sm btn-outline-success"
                          disabled={h.status === "approved"}
                          onClick={() => setHotelStatus(h, "approved")}
                        >
                          Approve
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          disabled={h.status === "rejected"}
                          onClick={() => setHotelStatus(h, "rejected")}
                        >
                          Reject
                        </button>
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          disabled={h.status === "suspended"}
                          onClick={() => setHotelStatus(h, "suspended")}
                        >
                          Suspend
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "bookings" && (
        <div className="card p-3">
          {bookings.length === 0 ? (
            <EmptyState title="No bookings found" message="Reservations across the platform will appear here." />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead><tr><th>Tourist</th><th>Hotel</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td>{b.tourist?.name}</td>
                      <td>{b.hotel?.name}</td>
                      <td className="small">
                        {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                      </td>
                      <td className="price-mono">{money(b.totalPrice)}</td>
                      <td><StatusBadge status={b.status} /></td>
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
