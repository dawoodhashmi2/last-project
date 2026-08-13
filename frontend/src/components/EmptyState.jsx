import { Link } from "react-router-dom";

export default function EmptyState({ title, message, actionLabel, actionTo, onAction, icon }) {
  return (
    <div className="text-center py-5 px-3">
      {icon && <div className="mb-3 text-brand d-inline-flex">{icon}</div>}
      <h3 className="h5 mb-2">{title}</h3>
      {message && <p className="text-muted small mx-auto" style={{ maxWidth: 380 }}>{message}</p>}
      {actionTo && (
        <Link className="btn btn-brand btn-sm mt-2" to={actionTo}>
          {actionLabel}
        </Link>
      )}
      {!actionTo && onAction && (
        <button className="btn btn-brand btn-sm mt-2" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
