class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    if (details) this.details = details;
  }
}

const badRequest = (m, d) => new ApiError(400, m || "Bad request", d);
const unauthorized = (m) => new ApiError(401, m || "Not authorized");
const forbidden = (m) => new ApiError(403, m || "Access denied");
const notFound = (m) => new ApiError(404, m || "Not found");
const conflict = (m) => new ApiError(409, m || "Conflict");
const validation = (m, d) => new ApiError(422, m || "Validation failed", d);

module.exports = { ApiError, badRequest, unauthorized, forbidden, notFound, conflict, validation };
