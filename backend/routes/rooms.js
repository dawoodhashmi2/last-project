const express = require("express");
const Room = require("../models/Room");
const { ROOM_TYPES } = require("../models/Room");
const Hotel = require("../models/Hotel");
const Booking = require("../models/Booking");
const { protect, authorize } = require("../middleware/auth");
const validateObjectId = require("../middleware/validateObjectId");
const asyncHandler = require("../utils/asyncHandler");
const { badRequest, forbidden, notFound } = require("../utils/ApiError");
const { getPaging, paginated } = require("../utils/pagination");
const { str, isObjectId, isHttpUrl } = require("../utils/validate");
const { parseStay, bookedRoomIds, isRoomAvailable } = require("../services/availability");

const router = express.Router();

const toArray = (value) =>
  (Array.isArray(value) ? value : String(value || "").split(","))
    .map((v) => str(v, 60))
    .filter(Boolean);

const pickRoomFields = (body) => {
  const data = {};
  if (body.roomNumber !== undefined) data.roomNumber = str(body.roomNumber, 30);
  if (body.name !== undefined) data.name = str(body.name, 80);
  if (body.description !== undefined) data.description = str(body.description, 2000);
  if (body.type !== undefined) {
    const type = str(body.type, 30);
    if (!ROOM_TYPES.includes(type)) throw badRequest("Room type must be one of: " + ROOM_TYPES.join(", "));
    data.type = type;
  }
  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) throw badRequest("Room price must be a positive number");
    data.price = price;
  }
  if (body.capacity !== undefined) {
    const capacity = Number(body.capacity);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20) {
      throw badRequest("Capacity must be a whole number between 1 and 20");
    }
    data.capacity = capacity;
  }
  if (body.amenities !== undefined) data.amenities = toArray(body.amenities).slice(0, 20);
  if (body.images !== undefined) {
    const images = toArray(body.images).slice(0, 10);
    if (images.some((i) => !isHttpUrl(i))) throw badRequest("Every room image must be a valid http(s) URL");
    data.images = images;
  }
  if (body.isAvailable !== undefined) data.isAvailable = body.isAvailable !== false;
  return data;
};

// Returns the hotel when the user may manage it, otherwise null/false.
const ownedHotel = async (user, hotelId) => {
  if (!isObjectId(hotelId)) return undefined;
  const hotel = await Hotel.findById(hotelId);
  if (!hotel) return null;
  if (user.role === "admin" || String(hotel.owner) === String(user._id)) return hotel;
  return false;
};

const assertOwned = (hotel) => {
  if (hotel === undefined) throw badRequest("Invalid hotel id");
  if (hotel === null) throw notFound("Hotel not found");
  if (hotel === false) throw forbidden("You can only manage rooms of your own hotels");
  return hotel;
};

// GET /api/rooms/types
router.get("/types", (req, res) => res.json(ROOM_TYPES));

// GET /api/rooms?hotel=&type=&checkIn=&checkOut=
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPaging(req.query, 50);
    const filter = {};
    if (req.query.hotel) {
      if (!isObjectId(req.query.hotel)) throw badRequest("Invalid hotel id");
      filter.hotel = req.query.hotel;
    }
    if (req.query.type) filter.type = str(req.query.type, 30);
    if (req.query.checkIn && req.query.checkOut) {
      const stay = parseStay(req.query.checkIn, req.query.checkOut, { allowPast: true });
      if (stay.error) throw badRequest(stay.error);
      filter._id = { $nin: await bookedRoomIds(stay.checkIn, stay.checkOut) };
      filter.isAvailable = true;
    }

    const [items, total] = await Promise.all([
      Room.find(filter).populate("hotel", "name city status").sort({ price: 1 }).skip(skip).limit(limit).lean(),
      Room.countDocuments(filter),
    ]);
    res.json(paginated(items, total, page, limit));
  })
);

// GET /api/rooms/:id
router.get(
  "/:id",
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const room = await Room.findById(req.params.id).populate("hotel", "name city status owner");
    if (!room) throw notFound("Room not found");
    res.json(room);
  })
);

// GET /api/rooms/:id/availability?checkIn=&checkOut=
router.get(
  "/:id/availability",
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const room = await Room.findById(req.params.id);
    if (!room) throw notFound("Room not found");

    const stay = parseStay(req.query.checkIn, req.query.checkOut);
    if (stay.error) throw badRequest(stay.error);

    const free = room.isAvailable && (await isRoomAvailable(room._id, stay.checkIn, stay.checkOut));
    res.json({
      available: free,
      nights: stay.nights,
      pricePerNight: room.price,
      totalPrice: free ? room.price * stay.nights : 0,
      capacity: room.capacity,
      message: free
        ? "This room is available for the selected dates"
        : "This room is already booked for the selected dates",
    });
  })
);

// POST /api/rooms
router.post(
  "/",
  protect,
  authorize("owner", "admin"),
  asyncHandler(async (req, res) => {
    const hotel = assertOwned(await ownedHotel(req.user, req.body.hotel));
    const data = pickRoomFields(req.body);
    if (!data.roomNumber) throw badRequest("Room number is required");
    if (data.price === undefined) throw badRequest("Room price is required");

    const room = await Room.create({ ...data, hotel: hotel._id });
    res.status(201).json(room);
  })
);

// PUT /api/rooms/:id
router.put(
  "/:id",
  protect,
  authorize("owner", "admin"),
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const room = await Room.findById(req.params.id);
    if (!room) throw notFound("Room not found");
    assertOwned(await ownedHotel(req.user, room.hotel));

    Object.assign(room, pickRoomFields(req.body));
    await room.save();
    res.json(room);
  })
);

// DELETE /api/rooms/:id
router.delete(
  "/:id",
  protect,
  authorize("owner", "admin"),
  validateObjectId(),
  asyncHandler(async (req, res) => {
    const room = await Room.findById(req.params.id);
    if (!room) throw notFound("Room not found");
    assertOwned(await ownedHotel(req.user, room.hotel));

    const active = await Booking.countDocuments({
      room: room._id,
      status: { $in: ["pending", "confirmed"] },
      checkOut: { $gte: new Date() },
    });
    if (active) throw badRequest("This room has upcoming bookings and cannot be deleted");

    await room.deleteOne();
    res.json({ message: "Room deleted" });
  })
);

module.exports = router;
