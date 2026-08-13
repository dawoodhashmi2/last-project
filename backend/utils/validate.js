const mongoose = require("mongoose");

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isEmail = (v) => typeof v === "string" && EMAIL_RE.test(v.trim());

// At least 8 chars, one lowercase, one uppercase, one digit.
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const isStrongPassword = (v) => typeof v === "string" && PASSWORD_RE.test(v);
const PASSWORD_HINT =
  "Password must be at least 8 characters and include an uppercase letter, a lowercase letter and a number";

const str = (v, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Strips $-prefixed keys and dots so user input can never become a Mongo operator.
const sanitize = (value) => {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith("$") || k.includes(".")) continue;
      out[k] = sanitize(v);
    }
    return out;
  }
  return value;
};

// Escapes a user string before it is used inside a RegExp query.
const escapeRegex = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isHttpUrl = (v) => {
  if (typeof v !== "string" || !v.trim()) return false;
  try {
    const u = new URL(v.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

const startOfDay = (d) => {
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return null;
  x.setHours(0, 0, 0, 0);
  return x;
};

module.exports = {
  isObjectId,
  isEmail,
  isStrongPassword,
  PASSWORD_HINT,
  str,
  sanitize,
  escapeRegex,
  isHttpUrl,
  startOfDay,
};
