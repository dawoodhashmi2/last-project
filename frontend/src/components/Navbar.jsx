import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import { IconBell, IconChevron, IconLogout, IconUser } from "./Icons";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [unread, setUnread] = useState(0);
  const menuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    let alive = true;
    api
      .get("/notifications")
      .then((res) => {
        if (!alive) return;
        const list = res.data;
        const n =
          typeof list?.unread === "number"
            ? list.unread
            : Array.isArray(list)
            ? list.filter((x) => x && x.read === false).length
            : 0;
        setUnread(n);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const links = [
    { to: "/", label: "Home", end: true },
    { to: "/hotels", label: "Stays" },
  ];
  if (user?.role === "tourist" || user?.role === "admin") {
    links.push({ to: "/dashboard", label: "Dashboard" }, { to: "/bookings", label: "Bookings" }, { to: "/wishlist", label: "Wishlist" });
  }
  if (user?.role === "owner" || user?.role === "admin") links.push({ to: "/owner", label: "Owner" });
  if (user?.role === "admin") links.push({ to: "/admin", label: "Admin" });

  return (
    <nav className={`navbar navbar-expand-lg sticky-top ${stuck ? "is-stuck" : ""}`}>
      <div className="container">
        <Link className="navbar-brand" to="/">
          <span>Safar</span>
          <span style={{ color: "var(--gold-deep)" }}>Stay</span>
          <span className="brand-urdu d-none d-sm-inline">سفر</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className={`collapse navbar-collapse ${open ? "show" : ""}`}>
          <ul className="navbar-nav me-auto ms-lg-4 my-3 my-lg-0">
            {links.map((l) => (
              <li className="nav-item" key={l.to}>
                <NavLink className="nav-link" to={l.to} end={l.end}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="d-flex align-items-center gap-3 pb-3 pb-lg-0">
            {user ? (
              <>
                <Link to="/notifications" className="position-relative d-inline-flex text-ink" aria-label="Notifications">
                  <IconBell size={20} />
                  {unread > 0 && (
                    <span
                      style={{
                        position: "absolute", top: -2, right: -2, width: 8, height: 8,
                        borderRadius: 999, background: "var(--gold)",
                      }}
                    />
                  )}
                </Link>
                <div className="position-relative" ref={menuRef}>
                  <button
                    className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2"
                    onClick={() => setMenu((v) => !v)}
                  >
                    <IconUser size={15} />
                    <span style={{ textTransform: "none", letterSpacing: 0 }}>{user.name?.split(" ")[0]}</span>
                    <IconChevron size={13} />
                  </button>
                  {menu && (
                    <div className="dropdown-menu show mt-2" style={{ right: 0, left: "auto", minWidth: 190 }}>
                      <div className="px-2 pt-1 pb-2">
                        <div className="small fw-semibold">{user.name}</div>
                        <div className="section-eyebrow" style={{ fontSize: "0.6rem" }}>{user.role}</div>
                      </div>
                      <div className="hairline my-1" />
                      {(user.role === "tourist" || user.role === "admin") && (
                        <Link className="dropdown-item" to="/dashboard">Dashboard</Link>
                      )}
                      <Link className="dropdown-item" to="/bookings">My bookings</Link>
                      <Link className="dropdown-item" to="/wishlist">Wishlist</Link>
                      <div className="hairline my-1" />
                      <button className="dropdown-item d-flex align-items-center gap-2 text-danger" onClick={handleLogout}>
                        <IconLogout size={15} /> Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link className="nav-link" to="/login">Sign in</Link>
                <Link className="btn btn-brand btn-sm" to="/register">Join</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
