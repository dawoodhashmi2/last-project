const express = require("express");
const Hotel = require("../models/Hotel");
const { HOTEL_STATUSES, AMENITIES } = require("../models/Hotel");
const Room = require("../models/Room");
const Review = require("../models/Review");
const Booking = require("../models/Booking");
const { protect, optionalAuth, authorize } = require("../middleware/auth");
const validateObjectId = require("../middleware/validateObjectId");
const asyncHandler = require("../utils/asyncHandler");
const { badRequest, forbidden, notFound } = require("../utils/ApiError");
const { getPaging, paginated } = require("../utils/pagination");
const { str, escapeRegex, isHttpUrl } = require("../utils/validate");
const { parseStay, bookedRoomIds } = require("../services/availability");
const { notify } = require("../services/notify");

const router = express.Router();

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { pricePerNight: 1 },
  price_desc: { pricePerNight: -1 },
  rating_desc: { rating: -1, reviewCount: -1 },
};

const toArray = (value) =>
  (Array.isArray(value) ? value : String(value || "").split(","))
    .map((v) => str(v, 60))
    .filter(Boolean);

// Only these fields can be written by an owner; status/rating/owner are server-controlled.
const pickHotelFields = (body) => {
  const data = {};
  if (body.name !== undefined) data.name = str(body.name, 120);
  if (body.description !== undefined) data.description = str(body.description, 4000);
  if (body.city !== undefined) data.city = str(body.city, 80);
  if (body.address !== undefined) data.address = str(body.address, 300);
  if (body.contactPhone !== undefined) data.contactPhone = str(body.contactPhone, 30);
  if (body.contactEmail !== undefined) data.contactEmail = str(body.contactEmail, 120);
  if (body.image !== undefined) {
    const img = str(body.image, 500);
    if (img && !isHttpUrl(img)) throw badRequest("Hotel image must be a valid http(s) URL");
    data.image = img;
  }
  if (body.images !== undefined) {
    const images = toArray(body.images).slice(0, 10);
    if (images.some((i) => !isHttpUrl(i))) throw badRequest("Every gallery image must be a valid http(s) URL");
    data.images = images;
  }
  if (body.amenities !== undefined) data.amenities = toArray(body.amenities).slice(0, 30);
  if (body.pricePerNight !== undefined) {
    const price = Number(body.pricePerNight);
    if (!Number.isFinite(price) || price < 0) throw badRequest("Price per night must be a positive number");
    data.pricePerNight = price;
  }
  return data;
};

// GET /api/hotels/amenities — the amenity list the UI renders (from the model, not hard-coded in React).
router.get("/amenities", (req, res) => res.json(AMENITIES));

// GET /api/hotels — public search. Only approved hotels are ever returned here.
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { search, city, minPrice, maxPrice, rating, amenities, roomType, sort } = req.query;
    const { page, limit, skip } = getPaging(req.query);

    const filter = { status: "approved" };
    if (search) filter.name = { $regex: escapeRegex(str(search, 80)), $options: "i" };
    if (city) filter.city = { $regex: escapeRegex(str(city, 80)), $options: "i" };
    if (minPrice || maxPrice) {
      filter.pricePerNight = {};
      if (minPrice && Number.isFinite(Number(minPrice))) filter.pricePerNight.$gte = Number(minPrice);
      if (maxPrice && Number.isFinite(Number(maxPrice))) filter.pricePerNight.$lte = Number(maxPrice);
      if (!Object.keys(filter.pricePerNight).length) delete filter.pricePerNight;
    }
    if (rating && Number.isFinite(Number(rating))) filter.rating = { $gte: Number(rating) };
    const amenityList = amenities ? toArray(amenities) : [];
    if (amenityList.length) filter.amenities = { $all: amenityList };

    // Room type and date availability are resolved through the Room/Booking
    // collections, then narrowed down to the matching hotels.
    const roomFilter = {};
    if (roomType) roomFilter.type = str(roomType, 30);

    let restrictToHotels = null;
    const wantsDates = req.query.checkIn && req.query.checkOut;
    if (wantsDates) {
      const stay = parseStay(req.query.checkIn, req.query.checkOut, { allowPast: true });
      if (stay.error) throw badRequest(stay.error);
      const busy = await bookedRoomIds(stay.checkIn, stay.checkOut);
      roomFilter._id = { $nin: busy };
      roomFilter.isAvailable = true;
    }
    if (Object.keys(roomFilter).length) {
      restrictToHotels = await Room.distinct("hotel", roomFilter);
      filter._id = { $in: restrictToHotels };
    }

    const sortBy = SORTS[str(sort, 20)] || SORTS.newest;
    const [items, total] = await Promise.all([
      Hotel.find(filter)
        .populate("owner", "name email")
        .sort(sortBy)
        .skip(skip)
        .limit(limit)
        .lean(),
      Hotel.countDocuments(filter),
    ]);

    res.json(paginated(items, total, page, limit));
  })
);

// GET /api/hotels/owner/my — hotels belonging to the signed-in owner (any status).
router.get(
  "/owner/my",
  protect,
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 50);
    const filter = { owner: req.user._id };
    const [items, total] = await Promise.all([
      Hotel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Hotel.countDocuments(filter),
    ]);
    res.json(paginated(items, total, page, limit));
  })
);

// GET /api/hotels/owner/stats — dynamic owner dashboard figures.
router.get(
  "/owner/stats",
  protect,
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    const hotels = await Hotel.find({ owner: req.user._id }).select("_id status").lean();
    const hotelIds = hotels.map((h) => h._id);

    const [rooms, reviews, byStatus, revenueAgg] = await Promise.all([
      Room.countDocuments({ hotel: { $in: hotelIds } }),
      Review.countDocuments({ hotel: { $in: hotelIds } }),
      Booking.aggregate([
        { $match: { hotel: { $in: hotelIds } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Booking.aggregate([
        { $match: { hotel: { $in: hotelIds }, status: { $in: ["confirmed", "completed"] } } },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
      ]),
    ]);

    const bookingsByStatus = byStatus.reduce((acc, x) => ({ ...acc, [x._id]: x.count }), {});
    const hotelsByStatus = hotels.reduce(
      (acc, h) => ({ ...acc, [h.status]: (acc[h.status] || 0) + 1 }),
      {}
    );

    res.json({
      hotels: hotels.length,
      hotelsByStatus,
      rooms,
      reviews,
      bookings: Object.values(bookingsByStatus).reduce((s, n) => s + n, 0),
      bookingsByStatus,
      revenue: revenueAgg[0] ? revenueAgg[0].total : 0,
    });
  })
);

// GET /api/hotels/:id — public detail. Non-approved hotels are only visible to
// their owner and to admins.
router.get(
  "/:id",
  validateObjectId(),
  optionalAuth,
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findById(req.params.id).populate("owner", "name email");
    if (!hotel) throw notFound("Hotel not found");

    const isOwner = req.user && String(hotel.owner._id) === String(req.user._id);
    const isAdmin = req.user && req.user.role === "admin";
    if (hotel.status !== "approved" && !isOwner && !isAdmin) {
      throw notFound("Hotel not found");
    }

    const rooms = await Room.find({ hotel: hotel._id }).sort({ price: 1 }).lean();
    res.json({ hotel, rooms });
  })
);

// POST /api/hotels — owners create hotels as "pending" until an admin approves.
router.post(
  "/",
  protect,
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    const data = pickHotelFields(req.body);
    if (!data.name) throw badRequest("Hotel name is required");
    if (!data.city) throw badRequest("City is required");
    if (data.pricePerNight === undefined) throw badRequest("Price per night is required");

    const hotel = await Hotel.create({
      ...data,
      owner: req.user._id,
      status: req.user.role === "admin" ? "approved" : "pending",
    });
    res.status(201).json(hotel);
  })
);

// PUT /api/hotels/:id
router.put(
  "/:id",
  protect,
  authorize("owner", "admin"),
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findById(req.params.id);
    if (!hotel) throw notFound("Hotel not found");
    if (req.user.role !== "admin" && String(hotel.owner) !== String(req.user._id)) {
      throw forbidden("You can only edit your own hotels");
    }
    Object.assign(hotel, pickHotelFields(req.body));
    // An edited hotel goes back through review unless an admin made the change.
    if (req.user.role !== "admin" && hotel.status === "rejected") {
      hotel.status = "pending";
      hotel.rejectionReason = "";
    }
    await hotel.save();
    res.json(hotel);
  })
);

// DELETE /api/hotels/:id
router.delete(
  "/:id",
  protect,
  authorize("owner", "admin"),
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findById(req.params.id);
    if (!hotel) throw notFound("Hotel not found");
    if (req.user.role !== "admin" && String(hotel.owner) !== String(req.user._id)) {
      throw forbidden("You can only delete your own hotels");
    }
    const activeBookings = await Booking.countDocuments({
      hotel: hotel._id,
      status: { $in: ["pending", "confirmed"] },
    });
    if (activeBookings) {
      throw badRequest(
        "This hotel has active bookings. Resolve or cancel them before deleting the hotel."
      );
    }
    await Promise.all([
      Room.deleteMany({ hotel: hotel._id }),
      Review.deleteMany({ hotel: hotel._id }),
    ]);
    await hotel.deleteOne();
    res.json({ message: "Hotel deleted" });
  })
);

// PATCH /api/hotels/:id/status — admin approves / rejects / suspends.
router.patch(
  "/:id/status",
  protect,
  authorize("admin"),
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const status = str(req.body.status, 20);
    if (!HOTEL_STATUSES.includes(status)) {
      throw badRequest("Status must be one of: " + HOTEL_STATUSES.join(", "));
    }
    const hotel = await Hotel.findById(req.params.id);
    if (!hotel) throw notFound("Hotel not found");

    hotel.status = status;
    hotel.rejectionReason = status === "rejected" ? str(req.body.reason, 500) : "";
    await hotel.save();

    await notify(
      hotel.owner,
      `Hotel ${status}`,
      `Your hotel "${hotel.name}" is now ${status}.` +
        (hotel.rejectionReason ? ` Reason: ${hotel.rejectionReason}` : ""),
      "hotel_status",
      `/owner`
    );
    res.json(hotel);
  })
);

// PATCH /api/hotels/:id/verify — kept for backwards compatibility; maps the old
// boolean flag onto the new status field.
router.patch(
  "/:id/verify",
  protect,
  authorize("admin"),
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findById(req.params.id);
    if (!hotel) throw notFound("Hotel not found");
    hotel.status = req.body.isVerified === false ? "pending" : "approved";
    await hotel.save();
    await notify(
      hotel.owner,
      `Hotel ${hotel.status}`,
      `Your hotel "${hotel.name}" is now ${hotel.status}.`,
      "hotel_status",
      "/owner"
    );
    res.json(hotel);
  })
);

module.exports = router;
