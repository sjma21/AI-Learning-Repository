import { logger } from "../utils/logger.js";

/**
 * Global Express error handler — catches thrown errors from routes/middleware.
 */
export function errorHandler(err, req, res, _next) {
  logger.error("http.unhandled_error", {
    path: req.path,
    message: err.message,
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });

  if (res.headersSent) {
    return;
  }

  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
}
