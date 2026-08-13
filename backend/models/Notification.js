const mongoose = require("mongoose");

const NOTIFICATION_TYPES = [
  "booking",
  "booking_status",
  "hotel_status",
  "review",
  "system",
];

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, maxlength: 140 },
    message: { type: String, default: "", maxlength: 1000 },
    type: { type: String, enum: NOTIFICATION_TYPES, default: "system" },
    link: { type: String, default: "" },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
