const { sanitize } = require("../utils/validate");

// Removes Mongo operators ($gt, dotted paths, ...) from anything the client sends.
module.exports = (req, res, next) => {
  if (req.body) req.body = sanitize(req.body);
  if (req.params) req.params = sanitize(req.params);
  if (req.query) {
    const cleaned = sanitize(req.query);
    for (const key of Object.keys(req.query)) delete req.query[key];
    Object.assign(req.query, cleaned);
  }
  next();
};
