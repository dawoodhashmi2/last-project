import { useEffect, useState } from "react";
import api from "../api/axios";
import HotelCard from "../components/HotelCard";
import Loader, { SkeletonCard } from "../components/Loader";
import EmptyState from "../components/EmptyState";
import { IconHeart } from "../components/Icons";

export default function Wishlist() {
  const [items, setItems] = useState(null);

  const load = () => api.get("/wishlist").then((res) => setItems(res.data)).catch(() => setItems([]));

  useEffect(() => {
    load();
  }, []);

  const remove = async (hotel) => {
    await api.delete(`/wishlist/${hotel._id}`);
    load();
  };

  return (
    <div className="container py-4">
      <div className="page-head">
        <div className="section-eyebrow mb-1">Saved for later</div>
        <h1 className="section-title">My Wishlist</h1>
      </div>

      {!items ? (
        <div className="row g-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div className="col-md-6 col-lg-4" key={i}><SkeletonCard /></div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<IconHeart size={30} />}
          title="Your wishlist is empty"
          message="Save stays you love and find them here whenever you're ready to book."
          actionLabel="Explore stays"
          actionTo="/hotels"
        />
      ) : (
        <div className="row g-4">
          {items.map((i) => (
            <div className="col-md-6 col-lg-4" key={i._id}>
              <HotelCard hotel={i.hotel} onWishlist={remove} wishlisted />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
