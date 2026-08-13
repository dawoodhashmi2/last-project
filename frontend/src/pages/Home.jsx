import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import HotelCard from "../components/HotelCard";
import Loader from "../components/Loader";
import Reveal from "../components/Reveal";
import SearchPanel from "../components/SearchPanel";
import { IconPin } from "../components/Icons";
import { heroImage } from "../lib/images";

export default function Home() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/hotels")
      .then((res) => setHotels(res.data.slice(0, 6)))
      .catch(() => setHotels([]))
      .finally(() => setLoading(false));
  }, []);

  const destinations = useMemo(() => {
    const counts = {};
    hotels.forEach((h) => {
      if (!h.city) return;
      counts[h.city] = (counts[h.city] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [hotels]);

  return (
    <div>
      <section className="hero">
        <div className="hero-media">
          <img src={heroImage} alt="A luxury hotel courtyard at dusk" />
        </div>
        <div className="container hero-content">
          <span className="eyebrow">Hunza to Karachi</span>
          <h1 className="mt-3">
            Find your next stay, <em>wherever</em>
            <br />
            the road leads.
          </h1>
          <p className="lead-copy mt-3 mb-0">
            One platform for tourists, hotel owners and administrators — search,
            book and manage stays across every corner of Pakistan.
          </p>
        </div>
      </section>

      <div className="container">
        <div style={{ marginTop: "-4.5rem", position: "relative", zIndex: 3 }}>
          <SearchPanel
            onSearch={(form) => {
              const params = new URLSearchParams();
              Object.entries(form).forEach(([k, v]) => {
                if (v) params.set(k, v);
              });
              navigate(`/hotels?${params.toString()}`);
            }}
          />
        </div>

        <section className="mt-5 pt-4">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <div className="section-eyebrow mb-1">Featured</div>
              <h2 className="section-title">Hotels worth the detour</h2>
            </div>
            <Link to="/hotels" className="btn btn-sm btn-outline-secondary">
              View all →
            </Link>
          </div>

          {loading ? (
            <Loader />
          ) : hotels.length === 0 ? (
            <div className="alert alert-info">
              No hotels yet. Start the backend and run <code>npm run seed</code> to add sample data.
            </div>
          ) : (
            <div className="row g-4">
              {hotels.map((h, i) => (
                <div className="col-md-6 col-lg-4" key={h._id}>
                  <Reveal delay={(i % 3) * 90}>
                    <HotelCard hotel={h} />
                  </Reveal>
                </div>
              ))}
            </div>
          )}
        </section>

        {destinations.length > 0 && (
          <section className="mt-5 pt-4">
            <div className="section-eyebrow mb-1">Explore</div>
            <h2 className="section-title mb-4">Popular destinations</h2>
            <div className="row g-3">
              {destinations.map(([city, count], i) => (
                <div className="col-6 col-md-4" key={city}>
                  <Reveal delay={i * 70}>
                    <Link
                      to={`/hotels?city=${encodeURIComponent(city)}`}
                      className="d-flex align-items-center justify-content-between p-3"
                      style={{ border: "1px solid var(--line-soft)", borderRadius: "var(--radius)" }}
                    >
                      <span className="d-inline-flex align-items-center gap-2">
                        <IconPin size={15} className="text-brand" />
                        <span className="display-serif" style={{ fontSize: "1.05rem" }}>{city}</span>
                      </span>
                      <span className="price-mono small text-muted">
                        {count} {count === 1 ? "stay" : "stays"}
                      </span>
                    </Link>
                  </Reveal>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="rule" />

        <section className="pb-5">
          <div className="row g-4">
            {[
              {
                t: "For Tourists",
                d: "Search hotels, book rooms, manage bookings and save favourites.",
              },
              {
                t: "For Hotel Owners",
                d: "Manage hotels and rooms, handle bookings and view revenue.",
              },
              {
                t: "For Administrators",
                d: "Monitor users, verify hotels and generate reports.",
              },
            ].map((x, i) => (
              <div className="col-md-4" key={x.t}>
                <Reveal delay={i * 90}>
                  <div className="h-100 p-4" style={{ borderTop: "2px solid var(--gold)" }}>
                    <h3 className="display-serif h5 text-brand">{x.t}</h3>
                    <p className="text-muted small mb-0">{x.d}</p>
                  </div>
                </Reveal>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
