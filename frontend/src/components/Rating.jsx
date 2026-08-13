import { IconStar } from "./Icons";

export default function Rating({ value = 0, count, size = 14, showValue = true }) {
  const v = Number(value) || 0;
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <span className="d-inline-flex align-items-center text-brand" style={{ gap: 2 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <IconStar key={i} size={size} filled={i <= Math.round(v)} />
        ))}
      </span>
      {showValue && <span className="price-mono small">{v.toFixed(1)}</span>}
      {typeof count === "number" && <span className="small text-muted">({count})</span>}
    </span>
  );
}
