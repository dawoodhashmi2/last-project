const Notification = require("../models/Notification");

// Small wrapper so notification creation can never break the main request flow.
const notify = async (user, title, message, type = "system", link = "") => {
  if (!user) return null;
  try {
    return await Notification.create({ user, title, message, type, link });
  } catch (err) {
    console.error("Notification failed:", err.message);
    return null;
  }
};

const notifyMany = async (users, title, message, type = "system", link = "") => {
  const ids = [...new Set((users || []).map(String))];
  return Promise.all(ids.map((u) => notify(u, title, message, type, link)));
};

module.exports = { notify, notifyMany };
