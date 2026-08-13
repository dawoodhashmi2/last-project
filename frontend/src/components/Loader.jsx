export default function Loader({ label = "Loading" }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-center">
      <svg width="34" height="34" viewBox="0 0 50 50" aria-hidden="true">
        <circle cx="25" cy="25" r="20" fill="none" stroke="rgba(22,24,28,0.1)" strokeWidth="2" />
        <circle cx="25" cy="25" r="20" fill="none" stroke="#c99a3f" strokeWidth="2" strokeLinecap="round" strokeDasharray="90 160">
          <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="1s" repeatCount="indefinite" />
        </circle>
      </svg>
      <div className="section-eyebrow mt-3">{label}</div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card hotel-card h-100">
      <div className="skeleton" style={{ aspectRatio: "4 / 3" }} />
      <div className="p-3">
        <div className="skeleton mb-2" style={{ height: 14, width: "60%" }} />
        <div className="skeleton mb-2" style={{ height: 10, width: "40%" }} />
        <div className="skeleton" style={{ height: 10, width: "80%" }} />
      </div>
    </div>
  );
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton mb-2" style={{ height: 46 }} />
      ))}
    </div>
  );
}
