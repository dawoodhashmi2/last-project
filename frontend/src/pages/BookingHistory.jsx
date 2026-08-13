import { useEffect, useState } from "react";
import api from "../api/axios";
import { SkeletonRows } from "../components/Loader";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import { IconCalendar } from "../components/Icons";
import { money, formatDate } from "../lib/images";

export default function BookingHistory() {
  const [bookings, setBookings] = useState(null);

  const load = () => api.get("/bookings/my").then((res) => setBookings(res.data)).catch(() => setBookings([]));

  useEffect(() => {
    load();
  }, []);

  const cancel = async (id) => {
    await api.patch(`/bookings/${id}/cancel`);
    load();
  };

  return (
    <div className="container py-4">
      <div className="page-head">
        <div className="section-eyebrow mb-1">Your trips</div>
        <h1 className="section-title">My Bookings</h1>
      </div>

      {!bookings ? (
        <div className="card p-4"><SkeletonRows rows={5} /></div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<IconCalendar size={30} />}
          title="No bookings yet"
          message="Once you reserve a stay, it will appear here with its dates and status."
          actionLabel="Browse stays"
          actionTo="/hotels"
        />
      ) : (
        <div className="card p-3">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Hotel</th>
                  <th>Room</th>
                  <th>Dates</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td>{b.hotel?.name}</td>
                    <td>{b.room?.roomNumber} ({b.room?.type})</td>
                    <td className="small">
                      {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                    </td>
                    <td className="price-mono">{money(b.totalPrice)}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td>
                      {["pending", "confirmed"].includes(b.status) && (
                        <button className="btn btn-sm btn-outline-danger" onClick={() => cancel(b._id)}>
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
