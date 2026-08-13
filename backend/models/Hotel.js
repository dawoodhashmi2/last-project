const mongoose = require("mongoose");

const HOTEL_STATUSES = ["pending", "approved", "rejected", "suspended"];
const AMENITIES = [
  "Wi-Fi",
  "Parking",
  "Air Conditioning",
  "Breakfast",
  "Restaurant",
  "Swimming Pool",
  "Room Service",
  "TV",
  "Laundry",
  "Gym",
  "Airport Shuttle",
  "Pet Friendly",
];

const hotelSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 4000 },
    city: { type: String, required: true, trim: true, maxlength: 80, index: true },
    address: { type: String, default: "", maxlength: 300 },
    contactPhone: { type: String, default: "", maxlength: 30 },
    contactEmail: { type: String, default: "", lowercase: true, trim: true, maxlength: 120 },
    image: { type: String, default: "" },
    images: [{ type: String }],
    amenities: [{ type: String, trim: true }],
    pricePerNight: { type: Number, required: true, min: 0, index: true },
    rating: { type: Number, default: 0, min: 0, max: 5, index: true },
    reviewCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: HOTEL_STATUSES, default: "pending", index: true },
    rejectionReason: { type: String, default: "", maxlength: 500 },
    // Kept for backwards compatibility with existing data/clients: mirrors status.
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

hotelSchema.index({ name: "text", city: "text", description: "text" });

// status is the single source of truth; isVerified is derived from it.
hotelSchema.pre("save", function (next) {
  this.isVerified = this.status === "approved";
  next();
});

hotelSchema.virtual("isPubliclyVisible").get(function () {
  return this.status === "approved";
});

module.exports = mongoose.model("Hotel", hotelSchema);
module.exports.HOTEL_STATUSES = HOTEL_STATUSES;
module.exports.AMENITIES = AMENITIES;
