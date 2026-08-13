import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { IconArrow } from "../components/Icons";

export default function TouristDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ bookings: 0, wishlist: 0, unread: 0 });

  useEffect(() => {
    Promise.all([
      api.get("/bookings/my").catch(() => ({ data: [] })),
      api.get("/wishlist").catch(() => ({ data: [] })),
      api.get("/notifications").catch(() => ({ data: [] })),
    ]).then(([b, w, n]) =>
      setStats({
        bookings: b.data.length,
        wishlist: w.data.length,
        unread: n.data.filter((x) => !x.isRead).length,
      })
    );
  }, []);

  const cards = [
    { label: "My Bookings", value: stats.bookings, to: "/bookings" },
    { label: "Wishlist Hotels", value: stats.wishlist, to: "/wishlist" },
    { label: "Unread Notifications", value: stats.unread, to: "/notifications" },
  ];

  return (
    <div className="container py-4">
      <div className="page-head">
        <div className="section-eyebrow mb-1">Dashboard</div>
        <h1 className="section-title">Welcome, {user?.name}</h1>
        <p className="section-lede mt-2">Your travel dashboard — bookings, saved stays and updates in one place.</p>
      </div>

      <div className="row g-3">
        {cards.map((c) => (
          <div className="col-md-4" key={c.label}>
            <Link to={c.to} className="text-decoration-none">
              <div className="card stat-card h-100">
                <h3 className="price-mono">{c.value}</h3>
                <div className="label">{c.label}</div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <Link to="/hotels" className="btn btn-brand d-inline-flex align-items-center gap-2">
          Browse hotels <IconArrow size={16} />
        </Link>
      </div>
    </div>
  );
}
