const { isObjectId } = require("../utils/validate");
const { badRequest } = require("../utils/ApiError");

// Route guard: rejects malformed Mongo ids with a clean 400 before any query runs.
const validateObjectId =
  (...params) =>
  (req, res, next) => {
    const keys = params.length ? params : ["id"];
    for (const key of keys) {
      const value = req.params[key];
      if (value !== undefined && !isObjectId(value)) {
        return next(badRequest(`Invalid ${key}`));
      }
    }
    next();
  };

module.exports = validateObjectId;
