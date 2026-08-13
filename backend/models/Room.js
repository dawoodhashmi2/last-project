const mongoose = require("mongoose");

const ROOM_TYPES = ["Single", "Double", "Twin", "Deluxe", "Suite", "Family"];

const roomSchema = new mongoose.Schema(
  {
    hotel: { type: mongoose.Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    roomNumber: { type: String, required: true, trim: true, maxlength: 30 },
    name: { type: String, default: "", trim: true, maxlength: 80 },
    type: { type: String, enum: ROOM_TYPES, default: "Single", index: true },
    description: { type: String, default: "", maxlength: 2000 },
    price: { type: Number, required: true, min: 0, index: true },
    capacity: { type: Number, default: 2, min: 1, max: 20 },
    amenities: [{ type: String, trim: true }],
    images: [{ type: String }],
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// A hotel cannot have two rooms with the same number.
roomSchema.index({ hotel: 1, roomNumber: 1 }, { unique: true });

module.exports = mongoose.model("Room", roomSchema);
module.exports.ROOM_TYPES = ROOM_TYPES;
