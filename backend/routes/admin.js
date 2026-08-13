const express = require("express");
const User = require("../models/User");
const { ALL_ROLES } = require("../models/User");
const Hotel = require("../models/Hotel");
const Room = require("../models/Room");
const Booking = require("../models/Booking");
const Review = require("../models/Review");
const Notification = require("../models/Notification");
const Wishlist = require("../models/Wishlist");
const { protect, authorize } = require("../middleware/auth");
const validateObjectId = require("../middleware/validateObjectId");
const asyncHandler = require("../utils/asyncHandler");
const { badRequest, conflict, notFound, validation } = require("../utils/ApiError");
const { getPaging, paginated } = require("../utils/pagination");
const {
  str,
  escapeRegex,
  isEmail,
  isStrongPassword,
  PASSWORD_HINT,
} = require("../utils/validate");
const { notifyMany } = require("../services/notify");

const router = express.Router();

// Every route below requires a valid admin session.
router.use(protect, authorize("admin"));

// GET /api/admin/users?role=&search=
router.get(
  "/users",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 20);
    const filter = {};
    if (req.query.role && ALL_ROLES.includes(req.query.role)) filter.role = req.query.role;
    if (req.query.search) {
      const rx = { $regex: escapeRegex(str(req.query.search, 80)), $options: "i" };
      filter.$or = [{ name: rx }, { email: rx }];
    }
    const [items, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);
    res.json(paginated(items.map((u) => u.toJSON()), total, page, limit));
  })
);

// POST /api/admin/users — the only way an admin account can be created through the API.
router.post(
  "/users",
  asyncHandler(async (req, res) => {
    const name = str(req.body.name, 80);
    const email = str(req.body.email, 120).toLowerCase();
    const role = str(req.body.role, 20) || "tourist";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    const errors = {};
    if (!name) errors.name = "Name is required";
    if (!isEmail(email)) errors.email = "A valid email address is required";
    if (!isStrongPassword(password)) errors.password = PASSWORD_HINT;
    if (!ALL_ROLES.includes(role)) errors.role = "Role must be tourist, owner or admin";
    if (Object.keys(errors).length) throw validation("Please correct the highlighted fields", errors);

    if (await User.exists({ email })) throw conflict("This email is already registered");

    const user = await User.create({
      name,
      email,
      password,
      role,
      phone: str(req.body.phone, 30),
    });
    res.status(201).json(user.toJSON());
  })
);

// PATCH /api/admin/users/:id/block
router.patch(
  "/users/:id/block",
  validateObjectId(),
  asyncHandler(async (req, res) => {
    if (String(req.params.id) === String(req.user._id)) {
      throw badRequest("You cannot block your own account");
    }
    const user = await User.findById(req.params.id);
    if (!user) throw notFound("User not found");
    user.isBlocked = req.body.isBlocked !== false;
    await user.save();
    res.json(user.toJSON());
  })
);

// PATCH /api/admin/users/:id/role
router.patch(
  "/users/:id/role",
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const role = str(req.body.role, 20);
    if (!ALL_ROLES.includes(role)) throw badRequest("Role must be tourist, owner or admin");
    if (String(req.params.id) === String(req.user._id)) {
      throw badRequest("You cannot change your own role");
    }
    const user = await User.findById(req.params.id);
    if (!user) throw notFound("User not found");
    user.role = role;
    await user.save();
    res.json(user.toJSON());
  })
);

// DELETE /api/admin/users/:id — also cleans up the data that belongs to them.
router.delete(
  "/users/:id",
  validateObjectId(),
  asyncHandler(async (req, res) => {
    if (String(req.params.id) === String(req.user._id)) {
      throw badRequest("You cannot delete your own account");
    }
    const user = await User.findById(req.params.id);
    if (!user) throw notFound("User not found");

    const hotelIds = await Hotel.distinct("_id", { owner: user._id });
    await Promise.all([
      Room.deleteMany({ hotel: { $in: hotelIds } }),
      Hotel.deleteMany({ _id: { $in: hotelIds } }),
      Booking.deleteMany({ $or: [{ tourist: user._id }, { hotel: { $in: hotelIds } }] }),
      Review.deleteMany({ $or: [{ user: user._id }, { hotel: { $in: hotelIds } }] }),
      Wishlist.deleteMany({ user: user._id }),
      Notification.deleteMany({ user: user._id }),
    ]);
    await user.deleteOne();
    res.json({ message: "User and related records deleted" });
  })
);

// GET /api/admin/hotels?status=&search= — every hotel, whatever its status.
router.get(
  "/hotels",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 20);
    const filter = {};
    if (req.query.status) filter.status = str(req.query.status, 20);
    if (req.query.search) {
      filter.name = { $regex: escapeRegex(str(req.query.search, 80)), $options: "i" };
    }
    const [items, total] = await Promise.all([
      Hotel.find(filter).populate("owner", "name email").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Hotel.countDocuments(filter),
    ]);
    res.json(paginated(items, total, page, limit));
  })
);

// GET /api/admin/reviews
router.get(
  "/reviews",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 20);
    const [items, total] = await Promise.all([
      Review.find()
        .populate("user", "name email")
        .populate("hotel", "name city")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Review.countDocuments(),
    ]);
    res.json(paginated(items, total, page, limit));
  })
);

// POST /api/admin/notifications — broadcast to a role or to every user.
router.post(
  "/notifications",
  asyncHandler(async (req, res) => {
    const title = str(req.body.title, 140);
    const message = str(req.body.message, 1000);
    const role = str(req.body.role, 20);
    if (!title) throw badRequest("A notification title is required");
    if (role && !ALL_ROLES.includes(role)) throw badRequest("Role must be tourist, owner or admin");

    const recipients = await User.distinct("_id", role ? { role } : {});
    if (!recipients.length) throw badRequest("There are no users matching that audience");

    await notifyMany(recipients, title, message, "system");
    res.status(201).json({ message: `Notification sent to ${recipients.length} user(s)` });
  })
);

// GET /api/admin/reports — all dashboard figures, computed from the database.
router.get(
  "/reports",
  asyncHandler(async (req, res) => {
    const [
      users,
      tourists,
      owners,
      admins,
      blocked,
      hotels,
      rooms,
      bookings,
      reviews,
      hotelStatusAgg,
      bookingStatusAgg,
      revenueAgg,
      recentBookings,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "tourist" }),
      User.countDocuments({ role: "owner" }),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ isBlocked: true }),
      Hotel.countDocuments(),
      Room.countDocuments(),
      Booking.countDocuments(),
      Review.countDocuments(),
      Hotel.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Booking.aggregate([
        { $match: { status: { $in: ["confirmed", "completed"] } } },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
      ]),
      Booking.find()
        .populate("hotel", "name city")
        .populate("tourist", "name")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const hotelsByStatus = hotelStatusAgg.reduce((a, x) => ({ ...a, [x._id]: x.count }), {});
    const bookingsByStatus = bookingStatusAgg.reduce((a, x) => ({ ...a, [x._id]: x.count }), {});

    res.json({
      users,
      tourists,
      owners,
      admins,
      blockedUsers: blocked,
      hotels,
      hotelsByStatus,
      pendingHotels: hotelsByStatus.pending || 0,
      approvedHotels: hotelsByStatus.approved || 0,
      // Legacy field kept so older clients keep working.
      verifiedHotels: hotelsByStatus.approved || 0,
      rooms,
      bookings,
      bookingsByStatus,
      reviews,
      revenue: revenueAgg[0] ? revenueAgg[0].total : 0,
      recentBookings,
    });
  })
);

module.exports = router;
