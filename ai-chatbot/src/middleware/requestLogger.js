import { logger } from "../utils/logger.js";

/**
 * Logs every HTTP request with method, path, status, and duration.
 */
export function requestLogger(req, res, next) {
  const start = Date.now();

  res.on("finish", () => {
    logger.info("http.request", {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - start,
    });
  });

  next();
}
