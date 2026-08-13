import { useEffect, useState } from "react";
import api from "../api/axios";
import { SkeletonRows } from "../components/Loader";
import EmptyState from "../components/EmptyState";
import { IconBell } from "../components/Icons";
import { formatDate } from "../lib/images";

export default function Notifications() {
  const [items, setItems] = useState(null);

  const load = () => api.get("/notifications").then((res) => setItems(res.data)).catch(() => setItems([]));

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    load();
  };

  const markAllRead = async () => {
    await api.patch("/notifications/read-all");
    load();
  };

  const clearAll = async () => {
    await api.delete("/notifications");
    load();
  };

  return (
    <div className="container py-4" style={{ maxWidth: 760 }}>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-3 page-head">
        <div>
          <div className="section-eyebrow mb-1">Updates</div>
          <h1 className="section-title">Notifications</h1>
        </div>
        {items && items.length > 0 && (
          <div className="d-flex gap-2">
            <button className="btn btn-sm btn-outline-secondary" onClick={markAllRead}>
              Mark all read
            </button>
            <button className="btn btn-sm btn-outline-danger" onClick={clearAll}>
              Clear all
            </button>
          </div>
        )}
      </div>

      {!items ? (
        <SkeletonRows rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<IconBell size={30} />}
          title="You're all caught up"
          message="New booking updates and account alerts will appear here."
        />
      ) : (
        <div>
          {items.map((n) => (
            <div
              key={n._id}
              className="d-flex align-items-start gap-3 py-3"
              style={{ borderBottom: "1px solid var(--line-soft)" }}
            >
              <span
                aria-hidden
                style={{
                  marginTop: 6,
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  flexShrink: 0,
                  background: n.isRead ? "transparent" : "var(--gold)",
                  border: n.isRead ? "1px solid var(--line)" : "none",
                }}
              />
              <div className="flex-grow-1">
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <strong className={n.isRead ? "text-muted" : ""}>{n.title}</strong>
                  {!n.isRead && (
                    <button className="btn btn-link btn-sm p-0" onClick={() => markRead(n._id)}>
                      Mark read
                    </button>
                  )}
                </div>
                <p className="mb-1 text-muted small">{n.message}</p>
                <span className="section-eyebrow" style={{ fontSize: "0.6rem" }}>{formatDate(n.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
