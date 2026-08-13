const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const { isEmail, isStrongPassword, PASSWORD_HINT } = require("./utils/validate");

const run = async () => {
  const name = (process.env.ADMIN_NAME || "").trim();
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!name || !isEmail(email) || !isStrongPassword(password)) {
    console.error(
      "Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.\n" + PASSWORD_HINT
    );
    process.exit(1);
  }

  await connectDB();
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = "admin";
    existing.isBlocked = false;
    existing.password = password;
    await existing.save();
    console.log("Existing account promoted to admin:", email);
  } else {
    await User.create({ name, email, password, role: "admin" });
    console.log("Admin account created:", email);
  }
  await mongoose.connection.close();
};

run().catch(async (err) => {
  console.error("Failed to create admin:", err.message);
  process.exit(1);
});
