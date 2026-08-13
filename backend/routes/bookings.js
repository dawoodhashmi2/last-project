const express = require("express");
const Booking = require("../models/Booking");
const { BOOKING_STATUSES } = require("../models/Booking");
const Room = require("../models/Room");
const Hotel = require("../models/Hotel");
const { protect, authorize } = require("../middleware/auth");
const validateObjectId = require("../middleware/validateObjectId");
const asyncHandler = require("../utils/asyncHandler");
const { badRequest, forbidden, notFound, conflict } = require("../utils/ApiError");
const { getPaging, paginated } = require("../utils/pagination");
const { str, isObjectId } = require("../utils/validate");
const { parseStay, findConflictingBooking } = require("../services/availability");
const { notify } = require("../services/notify");

const router = express.Router();

// Owners/admins may move a booking between these states.
const MANAGER_TRANSITIONS = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["completed", "cancelled"],
  rejected: [],
  cancelled: [],
  completed: [],
};

const populateBooking = (query) =>
  query
    .populate("hotel", "name city image status owner")
    .populate("room", "roomNumber name type price capacity")
    .populate("tourist", "name email phone");

// POST /api/bookings — the backend is the only authority on availability.
router.post(
  "/",
  protect,
  authorize("tourist", "admin"),
  asyncHandler(async (req, res) => {
    const roomId = req.body.room;
    if (!isObjectId(roomId)) throw badRequest("A valid room must be selected");

    const stay = parseStay(req.body.checkIn, req.body.checkOut);
    if (stay.error) throw badRequest(stay.error);

    const room = await Room.findById(roomId);
    if (!room) throw notFound("Room not found");
    if (!room.isAvailable) throw conflict("This room is not open for booking right now");

    const hotel = await Hotel.findById(room.hotel);
    if (!hotel) throw notFound("The hotel for this room no longer exists");
    if (hotel.status !== "approved") throw forbidden("This hotel is not accepting bookings yet");

    // The room must belong to the hotel the client thinks it does.
    if (req.body.hotel && String(req.body.hotel) !== String(hotel._id)) {
      throw badRequest("This room does not belong to the selected hotel");
    }

    const guests = Number(req.body.guests || 1);
    if (!Number.isInteger(guests) || guests < 1) throw badRequest("Guest count must be at least 1");
    if (guests > room.capacity) {
      throw badRequest(`This room accommodates a maximum of ${room.capacity} guest(s)`);
    }

    const clash = await findConflictingBooking(room._id, stay.checkIn, stay.checkOut);
    if (clash) throw conflict("This room is already booked for the selected dates");

    let booking;
    try {
      booking = await Booking.create({
        tourist: req.user._id,
        hotel: hotel._id,
        room: room._id,
        checkIn: stay.checkIn,
        checkOut: stay.checkOut,
        nights: stay.nights,
        guests,
        pricePerNight: room.price,
        totalPrice: room.price * stay.nights,
      });
    } catch (err) {
      if (err.code === 11000) throw conflict("This room is already booked for the selected dates");
      throw err;
    }

    // Re-check after the write to close the race window between two parallel requests.
    const raced = await findConflictingBooking(room._id, stay.checkIn, stay.checkOut, booking._id);
    if (raced) {
      await booking.deleteOne();
      throw conflict("This room was just booked by someone else for those dates");
    }

    await notify(
      req.user._id,
      "Booking requested",
      `Your booking at ${hotel.name} is pending confirmation.`,
      "booking",
      "/bookings"
    );
    await notify(
      hotel.owner,
      "New booking request",
      `${req.user.name} requested room ${room.roomNumber} at ${hotel.name}.`,
      "booking",
      "/owner"
    );

    res.status(201).json(await populateBooking(Booking.findById(booking._id)));
  })
);

// GET /api/bookings/my — signed-in tourist's own bookings.
router.get(
  "/my",
  protect,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 20);
    const filter = { tourist: req.user._id };
    if (req.query.status && BOOKING_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const [items, total] = await Promise.all([
      populateBooking(Booking.find(filter)).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Booking.countDocuments(filter),
    ]);
    res.json(paginated(items, total, page, limit));
  })
);

// GET /api/bookings/owner — bookings across the owner's hotels only.
router.get(
  "/owner",
  protect,
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 20);
    const hotelIds = await Hotel.distinct("_id", { owner: req.user._id });
    const filter = { hotel: { $in: hotelIds } };
    if (req.query.status && BOOKING_STATUSES.includes(req.query.status)) filter.status = req.query.status;
    if (req.query.hotel && isObjectId(req.query.hotel)) {
      if (!hotelIds.some((id) => String(id) === String(req.query.hotel))) {
        throw forbidden("This hotel does not belong to you");
      }
      filter.hotel = req.query.hotel;
    }
    const [items, total] = await Promise.all([
      populateBooking(Booking.find(filter)).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Booking.countDocuments(filter),
    ]);
    res.json(paginated(items, total, page, limit));
  })
);

// GET /api/bookings — admin only.
router.get(
  "/",
  protect,
  authorize("admin"),
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 20);
    const filter = {};
    if (req.query.status && BOOKING_STATUSES.includes(req.query.status)) filter.status = req.query.status;
    const [items, total] = await Promise.all([
      populateBooking(Booking.find(filter)).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Booking.countDocuments(filter),
    ]);
    res.json(paginated(items, total, page, limit));
  })
);

// GET /api/bookings/:id — the guest, the hotel owner and admins only.
router.get(
  "/:id",
  protect,
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const booking = await populateBooking(Booking.findById(req.params.id));
    if (!booking) throw notFound("Booking not found");

    const isGuest = String(booking.tourist._id) === String(req.user._id);
    const isOwner = booking.hotel && String(booking.hotel.owner) === String(req.user._id);
    if (!isGuest && !isOwner && req.user.role !== "admin") {
      throw forbidden("You do not have access to this booking");
    }
    res.json(booking);
  })
);

// PATCH /api/bookings/:id/status — owner of the hotel, or admin.
router.patch(
  "/:id/status",
  protect,
  authorize("owner", "admin"),
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const status = str(req.body.status, 20);
    if (!BOOKING_STATUSES.includes(status)) {
      throw badRequest("Status must be one of: " + BOOKING_STATUSES.join(", "));
    }

    const booking = await Booking.findById(req.params.id).populate("hotel", "name owner");
    if (!booking) throw notFound("Booking not found");
    if (req.user.role !== "admin" && String(booking.hotel.owner) !== String(req.user._id)) {
      throw forbidden("This booking belongs to another owner's hotel");
    }
    if (booking.status === status) return res.json(booking);
    if (req.user.role !== "admin" && !MANAGER_TRANSITIONS[booking.status].includes(status)) {
      throw badRequest(`A ${booking.status} booking cannot be changed to ${status}`);
    }

    booking.status = status;
    if (status === "cancelled" || status === "rejected") {
      booking.cancelledAt = new Date();
      booking.cancelledBy = req.user._id;
    }
    await booking.save();

    await notify(
      booking.tourist,
      "Booking " + status,
      `Your booking at ${booking.hotel.name} is now ${status}.`,
      "booking_status",
      "/bookings"
    );
    res.json(await populateBooking(Booking.findById(booking._id)));
  })
);

// PATCH /api/bookings/:id/cancel — the guest who made it (or an admin).
router.patch(
  "/:id/cancel",
  protect,
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id).populate("hotel", "name owner");
    if (!booking) throw notFound("Booking not found");
    if (String(booking.tourist) !== String(req.user._id) && req.user.role !== "admin") {
      throw forbidden("You can only cancel your own bookings");
    }
    if (["cancelled", "rejected", "completed"].includes(booking.status)) {
      throw badRequest(`A ${booking.status} booking cannot be cancelled`);
    }

    booking.status = "cancelled";
    booking.cancelledAt = new Date();
    booking.cancelledBy = req.user._id;
    await booking.save();

    // The dates are free again immediately: cancelled bookings never block availability.
    if (booking.hotel) {
      await notify(
        booking.hotel.owner,
        "Booking cancelled",
        `A booking at ${booking.hotel.name} was cancelled by the guest.`,
        "booking_status",
        "/owner"
      );
    }
    await notify(
      booking.tourist,
      "Booking cancelled",
      `Your booking at ${booking.hotel ? booking.hotel.name : "the hotel"} has been cancelled.`,
      "booking_status",
      "/bookings"
    );

    res.json(await populateBooking(Booking.findById(booking._id)));
  })
);

module.exports = router;
