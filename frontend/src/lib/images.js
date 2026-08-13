// Editorial imagery helpers. No API/data changes — these only provide
// deterministic, high-quality fallbacks when a record has no image.
const EDITORIAL = [
  "photo-1566073771259-6a8506099945",
  "photo-1582719508461-905c673771fd",
  "photo-1571003123894-1f0594d2b5d9",
  "photo-1618773928121-c32242e63f39",
  "photo-1590490360182-c33d57733427",
  "photo-1551882547-ff40c63fe5fa",
  "photo-1445019980597-93fa8acb246c",
  "photo-1611892440504-42a792e24d32",
];

const unsplash = (id, w = 1200, h = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80&h=${h}`;

const hashOf = (seed = "") => {
  let h = 0;
  for (let i = 0; i < String(seed).length; i += 1) h = (h * 31 + String(seed).charCodeAt(i)) >>> 0;
  return h;
};

export const hotelImage = (hotel, w = 1200, h = 900) => {
  if (hotel?.image) return hotel.image;
  const id = EDITORIAL[hashOf(hotel?._id || hotel?.name || "safar") % EDITORIAL.length];
  return unsplash(id, w, h);
};

export const galleryImages = (hotel, count = 5) => {
  const base = hotel?.images?.length ? hotel.images : [];
  const out = [...base];
  let i = 0;
  while (out.length < count) {
    const id = EDITORIAL[(hashOf((hotel?._id || "safar") + i) + i) % EDITORIAL.length];
    out.push(hotel?.image && out.length === 0 ? hotel.image : unsplash(id, 1200, 900));
    i += 1;
  }
  if (hotel?.image) out[0] = hotel.image;
  return out.slice(0, count);
};

export const heroImage = unsplash("photo-1582719508461-905c673771fd", 1920, 1200);
export const authImage = unsplash("photo-1618773928121-c32242e63f39", 1200, 1600);

export const money = (n) =>
  `Rs ${Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;

export const nights = (from, to) => {
  if (!from || !to) return 0;
  const ms = new Date(to) - new Date(from);
  return Math.max(0, Math.round(ms / 86400000));
};

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";
