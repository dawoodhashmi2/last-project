const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { unauthorized, forbidden } = require("../utils/ApiError");

// Verifies the bearer token and loads the current user.
const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) {
      return next(unauthorized("Not authorized, no token provided"));
    }
    const token = header.slice(7).trim();
    if (!token) return next(unauthorized("Not authorized, no token provided"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return next(unauthorized("Session is no longer valid"));
    if (user.isBlocked) return next(forbidden("Your account has been blocked"));

    // Tokens issued before the last password change are rejected.
    if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime()) {
      return next(unauthorized("Password was changed, please sign in again"));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") return next(unauthorized("Session expired, please sign in again"));
    return next(unauthorized("Not authorized, token failed"));
  }
};

// Optional auth: attaches req.user when a valid token is present, never fails.
const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return next();
  try {
    const decoded = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (user && !user.isBlocked) req.user = user;
  } catch {
    // ignored on purpose: the route is public
  }
  next();
};

const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(forbidden("This action requires one of these roles: " + roles.join(", ")));
    }
    next();
  };

module.exports = { protect, optionalAuth, authorize };
