const express = require("express");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/auth");
const validateObjectId = require("../middleware/validateObjectId");
const asyncHandler = require("../utils/asyncHandler");
const { notFound } = require("../utils/ApiError");
const { getPaging, paginated } = require("../utils/pagination");

const router = express.Router();

// GET /api/notifications
router.get(
  "/",
  protect,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 20);
    const filter = { user: req.user._id };
    if (req.query.unread === "true") filter.isRead = false;

    const [items, total, unread] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);
    res.json({ ...paginated(items, total, page, limit), unread });
  })
);

// GET /api/notifications/unread-count — drives the navbar badge.
router.get(
  "/unread-count",
  protect,
  asyncHandler(async (req, res) => {
    const unread = await Notification.countDocuments({ user: req.user._id, isRead: false });
    res.json({ unread });
  })
);

// PATCH /api/notifications/:id/read
router.patch(
  "/:id/read",
  protect,
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const item = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!item) throw notFound("Notification not found");
    res.json(item);
  })
);

// PATCH /api/notifications/read-all
router.patch(
  "/read-all",
  protect,
  asyncHandler(async (req, res) => {
    const result = await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { isRead: true }
    );
    res.json({ message: "All notifications marked as read", updated: result.modifiedCount });
  })
);

// DELETE /api/notifications/:id
router.delete(
  "/:id",
  protect,
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const removed = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!removed) throw notFound("Notification not found");
    res.json({ message: "Notification deleted" });
  })
);

// DELETE /api/notifications — clear all of the current user's notifications.
router.delete(
  "/",
  protect,
  asyncHandler(async (req, res) => {
    await Notification.deleteMany({ user: req.user._id });
    res.json({ message: "Notifications cleared" });
  })
);

module.exports = router;
