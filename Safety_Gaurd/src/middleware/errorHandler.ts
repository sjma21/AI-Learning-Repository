import type { Request, Response, NextFunction } from "express";
import { AppError, ApprovalRequiredError } from "../utils/errors.js";
import { logger } from "../logging/logger.js";
import { writeAuditLog } from "../logging/audit.js";

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const traceId = req.traceId ?? "unknown";

  if (err instanceof ApprovalRequiredError) {
    res.status(202).json({
      status: "approval_required",
      pendingActionId: err.pendingActionId,
      message: err.message,
      traceId,
    });
    return;
  }

  if (err instanceof AppError && err.isOperational) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      traceId,
    });
    return;
  }

  logger.error({ err, traceId }, "Unhandled error");
  writeAuditLog({
    traceId,
    userId: (req.body as { userId?: string })?.userId ?? "unknown",
    sessionId: (req.body as { sessionId?: string })?.sessionId ?? "unknown",
    eventType: "error",
    payload: { message: err.message },
  });

  res.status(500).json({
    error: "Internal server error",
    code: "INTERNAL_ERROR",
    traceId,
  });
}
