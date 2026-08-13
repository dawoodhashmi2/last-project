const express = require("express");
const Review = require("../models/Review");
const Hotel = require("../models/Hotel");
const Booking = require("../models/Booking");
const { protect } = require("../middleware/auth");
const validateObjectId = require("../middleware/validateObjectId");
const asyncHandler = require("../utils/asyncHandler");
const { badRequest, forbidden, notFound, conflict } = require("../utils/ApiError");
const { getPaging, paginated } = require("../utils/pagination");
const { str, isObjectId } = require("../utils/validate");
const { notify } = require("../services/notify");

const router = express.Router();

// Recomputes the hotel's average rating and review count in one aggregation.
const refreshRating = async (hotelId) => {
  const [agg] = await Review.aggregate([
    { $match: { hotel: new (require("mongoose").Types.ObjectId)(String(hotelId)) } },
    { $group: { _id: "$hotel", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Hotel.findByIdAndUpdate(hotelId, {
    rating: agg ? Math.round(agg.avg * 10) / 10 : 0,
    reviewCount: agg ? agg.count : 0,
  });
};

// GET /api/reviews?hotel=<id>
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 10);
    const filter = {};
    if (req.query.hotel) {
      if (!isObjectId(req.query.hotel)) throw badRequest("Invalid hotel id");
      filter.hotel = req.query.hotel;
    }
    const [items, total] = await Promise.all([
      Review.find(filter)
        .populate("user", "name avatar")
        .populate("hotel", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Review.countDocuments(filter),
    ]);
    res.json(paginated(items, total, page, limit));
  })
);

// GET /api/reviews/can-review/:hotelId — lets the UI show the form only when allowed.
router.get(
  "/can-review/:hotelId",
  protect,
  validateObjectId("hotelId"),
  asyncHandler(async (req, res) => {
    const [stayed, existing] = await Promise.all([
      Booking.exists({
        tourist: req.user._id,
        hotel: req.params.hotelId,
        status: { $in: ["confirmed", "completed"] },
      }),
      Review.exists({ user: req.user._id, hotel: req.params.hotelId }),
    ]);
    res.json({
      canReview: Boolean(stayed) && !existing,
      hasStayed: Boolean(stayed),
      alreadyReviewed: Boolean(existing),
    });
  })
);

// POST /api/reviews — only guests with a confirmed/completed stay may review.
router.post(
  "/",
  protect,
  asyncHandler(async (req, res) => {
    const hotelId = req.body.hotel;
    if (!isObjectId(hotelId)) throw badRequest("A valid hotel must be selected");

    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw badRequest("Rating must be a whole number between 1 and 5");
    }

    const hotel = await Hotel.findById(hotelId);
    if (!hotel) throw notFound("Hotel not found");

    const booking = await Booking.findOne({
      tourist: req.user._id,
      hotel: hotel._id,
      status: { $in: ["confirmed", "completed"] },
    }).select("_id");
    if (!booking) throw forbidden("Only guests with a confirmed stay at this hotel can review it");

    if (await Review.exists({ user: req.user._id, hotel: hotel._id })) {
      throw conflict("You have already reviewed this hotel");
    }

    const review = await Review.create({
      hotel: hotel._id,
      user: req.user._id,
      booking: booking._id,
      rating,
      comment: str(req.body.comment, 2000),
    });
    await refreshRating(hotel._id);
    await notify(
      hotel.owner,
      "New review",
      `${req.user.name} left a ${rating}-star review on ${hotel.name}.`,
      "review",
      "/owner"
    );

    res.status(201).json(await review.populate("user", "name avatar"));
  })
);

// PUT /api/reviews/:id — the author only.
router.put(
  "/:id",
  protect,
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw notFound("Review not found");
    if (String(review.user) !== String(req.user._id)) throw forbidden("You can only edit your own review");

    if (req.body.rating !== undefined) {
      const rating = Number(req.body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw badRequest("Rating must be a whole number between 1 and 5");
      }
      review.rating = rating;
    }
    if (req.body.comment !== undefined) review.comment = str(req.body.comment, 2000);
    await review.save();
    await refreshRating(review.hotel);
    res.json(await review.populate("user", "name avatar"));
  })
);

// DELETE /api/reviews/:id — the author or an admin.
router.delete(
  "/:id",
  protect,
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw notFound("Review not found");
    if (String(review.user) !== String(req.user._id) && req.user.role !== "admin") {
      throw forbidden("You can only delete your own review");
    }
    const hotelId = review.hotel;
    await review.deleteOne();
    await refreshRating(hotelId);
    res.json({ message: "Review deleted" });
  })
);

module.exports = router;
