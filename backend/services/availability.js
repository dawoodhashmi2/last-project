const Booking = require("../models/Booking");
const { BLOCKING_STATUSES } = require("../models/Booking");
const { startOfDay } = require("../utils/validate");

const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Validates a date range for a stay. Returns { error } or { checkIn, checkOut, nights }.
const parseStay = (checkInRaw, checkOutRaw, { allowPast = false } = {}) => {
  const checkIn = startOfDay(checkInRaw);
  const checkOut = startOfDay(checkOutRaw);
  if (!checkIn || !checkOut) return { error: "Valid check-in and check-out dates are required" };
  if (checkOut <= checkIn) return { error: "Check-out date must be after the check-in date" };
  if (!allowPast && checkIn < startOfDay(new Date())) {
    return { error: "Check-in date cannot be in the past" };
  }
  const nights = Math.round((checkOut - checkIn) / MS_PER_DAY);
  if (nights < 1) return { error: "A stay must be at least one night" };
  if (nights > 365) return { error: "A stay cannot be longer than 365 nights" };
  return { checkIn, checkOut, nights };
};

// The room is unavailable when any non-cancelled/non-rejected booking overlaps.
// Overlap rule: existing.checkIn < requested.checkOut AND existing.checkOut > requested.checkIn.
const findConflictingBooking = (roomId, checkIn, checkOut, excludeBookingId) => {
  const query = {
    room: roomId,
    status: { $in: BLOCKING_STATUSES },
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
  };
  if (excludeBookingId) query._id = { $ne: excludeBookingId };
  return Booking.findOne(query).select("_id checkIn checkOut status");
};

const isRoomAvailable = async (roomId, checkIn, checkOut, excludeBookingId) =>
  !(await findConflictingBooking(roomId, checkIn, checkOut, excludeBookingId));

// Ids of rooms that are booked at any point inside the range (used by hotel search).
const bookedRoomIds = async (checkIn, checkOut) =>
  Booking.distinct("room", {
    status: { $in: BLOCKING_STATUSES },
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
  });

module.exports = { parseStay, findConflictingBooking, isRoomAvailable, bookedRoomIds, MS_PER_DAY };
