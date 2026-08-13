const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { PUBLIC_ROLES } = require("../models/User");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const { badRequest, unauthorized, conflict, validation } = require("../utils/ApiError");
const { isEmail, isStrongPassword, PASSWORD_HINT, str } = require("../utils/validate");

const router = express.Router();

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const authPayload = (user) => ({ user: user.toJSON(), token: signToken(user) });

// POST /api/auth/register — public. Only tourist/owner may be requested here;
// any attempt to self-register as admin is rejected outright.
router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const name = str(req.body.name, 80);
    const email = str(req.body.email, 120).toLowerCase();
    const phone = str(req.body.phone, 30);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const requestedRole = str(req.body.role, 20) || "tourist";

    const errors = {};
    if (!name) errors.name = "Name is required";
    if (!isEmail(email)) errors.email = "A valid email address is required";
    if (!isStrongPassword(password)) errors.password = PASSWORD_HINT;
    if (!PUBLIC_ROLES.includes(requestedRole)) {
      errors.role = "You can only register as a tourist or a hotel owner";
    }
    if (Object.keys(errors).length) throw validation("Please correct the highlighted fields", errors);

    if (await User.exists({ email })) throw conflict("This email is already registered");

    const user = await User.create({ name, email, password, phone, role: requestedRole });
    res.status(201).json(authPayload(user));
  })
);

// POST /api/auth/login
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const email = str(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!email || !password) throw badRequest("Email and password are required");

    const user = await User.findOne({ email });
    // Same message for unknown email and wrong password (no account enumeration).
    if (!user || !(await user.matchPassword(password))) {
      throw unauthorized("Invalid email or password");
    }
    if (user.isBlocked) throw unauthorized("Your account has been blocked. Contact support.");

    res.json(authPayload(user));
  })
);

// GET /api/auth/me
router.get("/me", protect, (req, res) => res.json(req.user.toJSON()));

// PUT /api/auth/profile
router.put(
  "/profile",
  protect,
  asyncHandler(async (req, res) => {
    const name = str(req.body.name, 80);
    if (name) req.user.name = name;
    if (req.body.phone !== undefined) req.user.phone = str(req.body.phone, 30);
    if (req.body.avatar !== undefined) req.user.avatar = str(req.body.avatar, 500);
    await req.user.save();
    res.json(req.user.toJSON());
  })
);

// PUT /api/auth/password
router.put(
  "/password",
  protect,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      throw badRequest("Current password and new password are required");
    }
    if (!(await req.user.matchPassword(currentPassword))) {
      throw unauthorized("Your current password is incorrect");
    }
    if (!isStrongPassword(newPassword)) throw validation(PASSWORD_HINT, { newPassword: PASSWORD_HINT });
    if (currentPassword === newPassword) {
      throw badRequest("The new password must be different from the current one");
    }
    req.user.password = newPassword;
    await req.user.save();
    res.json({ message: "Password updated. Please sign in again.", token: signToken(req.user) });
  })
);

// POST /api/auth/forgot-password
// No mail service is configured in this project, so the one-time token is
// returned in the response. Only its SHA-256 hash is stored in the database.
router.post(
  "/forgot-password",
  asyncHandler(async (req, res) => {
    const email = str(req.body.email, 120).toLowerCase();
    if (!isEmail(email)) throw badRequest("A valid email address is required");

    const user = await User.findOne({ email });
    const generic = {
      message: "If an account exists for this email, a reset token has been issued.",
    };
    if (!user || user.isBlocked) return res.json(generic);

    const rawToken = user.createPasswordResetToken();
    await user.save();
    res.json({ ...generic, resetToken: rawToken, expiresInMinutes: 30 });
  })
);

// POST /api/auth/reset-password
router.post(
  "/reset-password",
  asyncHandler(async (req, res) => {
    const token = str(req.body.token, 200);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!token) throw badRequest("A reset token is required");
    if (!isStrongPassword(password)) throw validation(PASSWORD_HINT, { password: PASSWORD_HINT });

    const user = await User.findOne({
      resetPasswordToken: User.hashResetToken(token),
      resetPasswordExpires: { $gt: new Date() },
    }).select("+resetPasswordToken +resetPasswordExpires");
    if (!user) throw badRequest("This reset link is invalid or has expired");

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ message: "Password reset successfully. You can sign in now." });
  })
);

module.exports = router;
