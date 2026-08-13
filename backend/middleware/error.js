const notFound = (req, res) =>
  res.status(404).json({ message: "Route not found: " + req.originalUrl });

// Central error handler: converts known error shapes into clean API responses
// and never leaks stack traces or driver internals to the client.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || "Server error";
  let details = err.details;

  if (err.name === "CastError") {
    status = 400;
    message = `Invalid ${err.path || "id"}`;
  } else if (err.name === "ValidationError" && err.errors) {
    status = 422;
    message = "Validation failed";
    details = Object.fromEntries(
      Object.entries(err.errors).map(([field, e]) => [field, e.message])
    );
  } else if (err.code === 11000) {
    status = 409;
    message = "Duplicate value: " + Object.keys(err.keyPattern || { field: 1 }).join(", ");
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Session expired, please sign in again";
  }

  if (status >= 500) {
    // Server-side only. Never returned to the client.
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    message = "Something went wrong on the server";
    details = undefined;
  }

  res.status(status).json(details ? { message, details } : { message });
};

module.exports = { notFound, errorHandler };
