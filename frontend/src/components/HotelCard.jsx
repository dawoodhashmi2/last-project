import { Link } from "react-router-dom";
import { hotelImage, money } from "../lib/images";
import { IconHeart, IconPin } from "./Icons";
import Rating from "./Rating";

export default function HotelCard({ hotel, onWishlist, wishlisted }) {
  return (
    <article className="card hotel-card h-100">
      <div className="media">
        <Link to={`/hotels/${hotel._id}`} aria-label={hotel.name}>
          <img src={hotelImage(hotel, 900, 700)} alt={hotel.name} loading="lazy" />
        </Link>
        {onWishlist && (
          <button
            onClick={() => onWishlist(hotel)}
            aria-label="Toggle wishlist"
            className="d-inline-flex align-items-center justify-content-center"
            style={{
              position: "absolute", top: 12, right: 12, width: 34, height: 34,
              borderRadius: 999, border: "none",
              background: "rgba(255,255,255,0.92)",
              color: wishlisted ? "var(--clay)" : "var(--ink)",
            }}
          >
            <IconHeart size={16} filled={!!wishlisted} />
          </button>
        )}
      </div>
      <div className="p-3 p-lg-4 d-flex flex-column flex-grow-1">
        <div className="d-flex align-items-center justify-content-between gap-2">
          <span className="small text-muted d-inline-flex align-items-center gap-1">
            <IconPin size={13} /> {hotel.city}
          </span>
          <Rating value={hotel.rating || 0} size={12} showValue />
        </div>
        <h3 className="h6 mt-2 mb-2" style={{ fontSize: "1.12rem" }}>
          <Link to={`/hotels/${hotel._id}`}>{hotel.name}</Link>
        </h3>
        <p className="small text-muted flex-grow-1 mb-3">
          {(hotel.description || "").slice(0, 92)}
          {(hotel.description || "").length > 92 ? "…" : ""}
        </p>
        <div className="d-flex align-items-end justify-content-between pt-3" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <div>
            <div className="section-eyebrow" style={{ fontSize: "0.6rem" }}>From</div>
            <div className="price-mono" style={{ fontSize: "1.05rem" }}>
              {money(hotel.pricePerNight)} <span className="text-muted small">/ night</span>
            </div>
          </div>
          <Link className="btn btn-outline-secondary btn-sm" to={`/hotels/${hotel._id}`}>
            View
          </Link>
        </div>
      </div>
    </article>
  );
}
