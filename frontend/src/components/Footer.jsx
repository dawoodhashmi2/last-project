import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer mt-auto">
      <div className="container">
        <div className="row g-5">
          <div className="col-lg-5">
            <div className="navbar-brand" style={{ color: "var(--paper)" }}>
              <span style={{ color: "var(--paper)" }}>Safar</span>
              <span style={{ color: "var(--gold-soft)" }}>Stay</span>
              <span className="brand-urdu">سفر</span>
            </div>
            <p className="mt-3" style={{ maxWidth: 360, fontSize: "0.92rem" }}>
              A considered collection of stays across Pakistan — from the glacial quiet of Hunza
              to the salt air of Karachi.
            </p>
          </div>
          <div className="col-6 col-lg-2">
            <div className="foot-head mb-3">Explore</div>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              <li><Link to="/hotels">All stays</Link></li>
              <li><Link to="/hotels?sort=rating_desc">Highest rated</Link></li>
              <li><Link to="/hotels?sort=price_asc">Best value</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <div className="foot-head mb-3">Account</div>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              <li><Link to="/login">Sign in</Link></li>
              <li><Link to="/register">Create account</Link></li>
              <li><Link to="/bookings">My bookings</Link></li>
            </ul>
          </div>
          <div className="col-lg-3">
            <div className="foot-head mb-3">Concierge</div>
            <p className="mb-1" style={{ fontSize: "0.92rem" }}>concierge@safarstay.pk</p>
            <p style={{ fontSize: "0.92rem" }}>+92 21 555 0199</p>
          </div>
        </div>
        <div className="d-flex flex-wrap justify-content-between gap-2 mt-5 pt-4" style={{ borderTop: "1px solid rgba(251,248,243,0.12)" }}>
          <span className="foot-head">© {new Date().getFullYear()} SafarStay</span>
          <span className="foot-head">Hunza · Skardu · Lahore · Karachi</span>
        </div>
      </div>
    </footer>
  );
}
