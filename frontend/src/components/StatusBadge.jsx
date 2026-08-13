const MAP = {
  confirmed: "bg-success",
  approved: "bg-success",
  active: "bg-success",
  available: "bg-success",
  pending: "bg-warning",
  processing: "bg-warning",
  cancelled: "bg-danger",
  canceled: "bg-danger",
  rejected: "bg-danger",
  blocked: "bg-danger",
  completed: "bg-info",
  default: "bg-secondary",
};

export default function StatusBadge({ status }) {
  const key = String(status || "").toLowerCase();
  return <span className={`badge ${MAP[key] || MAP.default}`}>{status || "—"}</span>;
}
