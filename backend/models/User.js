const crypto = require("crypto");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Roles a visitor may pick during public registration. "admin" is deliberately
// excluded — admins are created by other admins or the create-admin script.
const PUBLIC_ROLES = ["tourist", "owner"];
const ALL_ROLES = ["tourist", "owner", "admin"];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, minlength: 8, select: true },
    phone: { type: String, default: "", trim: true, maxlength: 30 },
    avatar: { type: String, default: "" },
    role: { type: String, enum: ALL_ROLES, default: "tourist", index: true },
    isBlocked: { type: Boolean, default: false },
    passwordChangedAt: { type: Date },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
  next();
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(String(plain || ""), this.password);
};

// Returns the raw token (sent to the user once); only its hash is stored.
userSchema.methods.createPasswordResetToken = function () {
  const raw = crypto.randomBytes(32).toString("hex");
  this.resetPasswordToken = crypto.createHash("sha256").update(raw).digest("hex");
  this.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  return raw;
};

userSchema.statics.hashResetToken = (raw) =>
  crypto.createHash("sha256").update(String(raw || "")).digest("hex");

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
module.exports.PUBLIC_ROLES = PUBLIC_ROLES;
module.exports.ALL_ROLES = ALL_ROLES;
