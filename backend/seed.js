// Development seed data. Credentials come from .env so nothing secret is committed.
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Hotel = require("./models/Hotel");
const Room = require("./models/Room");
const Booking = require("./models/Booking");
const Review = require("./models/Review");
const Wishlist = require("./models/Wishlist");
const Notification = require("./models/Notification");

const DEMO_PASSWORD = process.env.SEED_PASSWORD || "Passw0rd!";

const hotelSeed = [
  {
    name: "Pearl Continental",
    city: "Lahore",
    pricePerNight: 12000,
    amenities: ["Wi-Fi", "Parking", "Swimming Pool", "Restaurant", "Air Conditioning"],
    description: "Colonial-era grandeur a short walk from the Mall Road.",
  },
  {
    name: "Serena Hunza",
    city: "Hunza",
    pricePerNight: 15500,
    amenities: ["Wi-Fi", "Breakfast", "Restaurant", "Room Service"],
    description: "Terraced rooms looking straight onto Rakaposhi.",
  },
  {
    name: "Movenpick Karachi",
    city: "Karachi",
    pricePerNight: 18000,
    amenities: ["Wi-Fi", "Gym", "Swimming Pool", "Airport Shuttle", "Laundry"],
    description: "Business-district comfort minutes from the coastline.",
  },
  {
    name: "Shangrila Skardu",
    city: "Skardu",
    pricePerNight: 9800,
    amenities: ["Wi-Fi", "Parking", "Breakfast", "TV"],
    description: "Lakeside cottages beside the Lower Kachura water.",
  },
];

const run = async () => {
  await connectDB();
  await Promise.all([
    User.deleteMany({}),
    Hotel.deleteMany({}),
    Room.deleteMany({}),
    Booking.deleteMany({}),
    Review.deleteMany({}),
    Wishlist.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const admin = await User.create({
    name: "Administrator",
    email: process.env.ADMIN_EMAIL || "admin@safarstay.local",
    password: process.env.ADMIN_PASSWORD || DEMO_PASSWORD,
    role: "admin",
  });
  const owner = await User.create({
    name: "Hotel Owner",
    email: "owner@safarstay.local",
    password: DEMO_PASSWORD,
    role: "owner",
  });
  await User.create({
    name: "Tourist",
    email: "tourist@safarstay.local",
    password: DEMO_PASSWORD,
    role: "tourist",
  });

  for (const [i, h] of hotelSeed.entries()) {
    const hotel = await Hotel.create({
      ...h,
      owner: owner._id,
      address: `${h.city} city centre`,
      contactPhone: "+92 300 0000000",
      contactEmail: "owner@safarstay.local",
      // The last hotel stays pending so the admin approval flow can be tried out.
      status: i === hotelSeed.length - 1 ? "pending" : "approved",
    });
    await Room.insertMany([
      { hotel: hotel._id, roomNumber: "101", type: "Single", price: h.pricePerNight, capacity: 1 },
      { hotel: hotel._id, roomNumber: "102", type: "Double", price: h.pricePerNight * 1.4, capacity: 2 },
      { hotel: hotel._id, roomNumber: "201", type: "Suite", price: h.pricePerNight * 2.2, capacity: 4 },
    ]);
  }

  console.log("Seed complete.");
  console.log("Admin:", admin.email);
  console.log("Owner: owner@safarstay.local");
  console.log("Tourist: tourist@safarstay.local");
  console.log("Password for all seeded accounts comes from SEED_PASSWORD / ADMIN_PASSWORD in .env");
  await mongoose.connection.close();
};

run().catch((err) => {
  console.error("Seeding failed:", err.message);
  process.exit(1);
});
