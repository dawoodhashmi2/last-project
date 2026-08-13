const express = require("express");
const Wishlist = require("../models/Wishlist");
const Hotel = require("../models/Hotel");
const { protect } = require("../middleware/auth");
const validateObjectId = require("../middleware/validateObjectId");
const asyncHandler = require("../utils/asyncHandler");
const { badRequest, notFound } = require("../utils/ApiError");
const { getPaging, paginated } = require("../utils/pagination");
const { isObjectId } = require("../utils/validate");

const router = express.Router();

// GET /api/wishlist — stored in MongoDB, scoped to the signed-in user.
router.get(
  "/",
  protect,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 12);
    const filter = { user: req.user._id };
    const [rows, total] = await Promise.all([
      Wishlist.find(filter).populate("hotel").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Wishlist.countDocuments(filter),
    ]);
    // Skip entries whose hotel was deleted in the meantime.
    res.json(paginated(rows.filter((r) => r.hotel), total, page, limit));
  })
);

// GET /api/wishlist/ids — light payload used to render the heart icons.
router.get(
  "/ids",
  protect,
  asyncHandler(async (req, res) => {
    const ids = await Wishlist.distinct("hotel", { user: req.user._id });
    res.json(ids.map(String));
  })
);

// POST /api/wishlist { hotel }
router.post(
  "/",
  protect,
  asyncHandler(async (req, res) => {
    if (!isObjectId(req.body.hotel)) throw badRequest("A valid hotel must be provided");
    if (!(await Hotel.exists({ _id: req.body.hotel }))) throw notFound("Hotel not found");

    const existing = await Wishlist.findOne({ user: req.user._id, hotel: req.body.hotel });
    if (existing) return res.status(200).json(existing);

    const item = await Wishlist.create({ user: req.user._id, hotel: req.body.hotel });
    res.status(201).json(item);
  })
);

// DELETE /api/wishlist/:hotelId
router.delete(
  "/:hotelId",
  protect,
  validateObjectId("hotelId"),
  asyncHandler(async (req, res) => {
    const removed = await Wishlist.findOneAndDelete({
      user: req.user._id,
      hotel: req.params.hotelId,
    });
    if (!removed) throw notFound("This hotel is not in your wishlist");
    res.json({ message: "Removed from wishlist" });
  })
);

module.exports = router;
