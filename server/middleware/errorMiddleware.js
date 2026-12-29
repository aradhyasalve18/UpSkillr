/**
 * 404 handler for unmatched routes.
 */
function notFound(req, _res, next) {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.status = 404;
  next(err);
}

/**
 * Central Express error handler.
 * Normalises thrown/rejected errors into { success: false, message, status }.
 */
function errorHandler(err, _req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err.name === "CastError") {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  } else if (err.code === 11000) {
    status = 409;
    const fields = Object.keys(err.keyValue || {});
    message = fields.length
      ? `Duplicate value for ${fields.join(", ")}`
      : "Duplicate resource conflict";
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Invalid or expired authentication token";
  }

  if (status >= 500 && process.env.NODE_ENV === "production") {
    message = "Internal server error";
  }

  res.status(status).json({
    success: false,
    message,
    status,
  });
}

module.exports = { notFound, errorHandler };
