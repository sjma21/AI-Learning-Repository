import { Router } from "express";
import { chatRequestSchema, approveActionSchema } from "../validators/schemas.js";
import { validateBody } from "../middleware/validateRequest.js";
import { runSafeAgent } from "../agents/safeAgent.js";
import { resolveApproval } from "../services/approvalService.js";
import { getAuditLogs } from "../logging/audit.js";
import { getTokenUsage } from "../utils/costTracker.js";

export const apiRouter = Router();

apiRouter.post("/chat", validateBody(chatRequestSchema), async (req, res, next) => {
  try {
    const body = req.body as {
      message: string;
      userId: string;
      sessionId: string;
      useRag?: boolean;
    };

    const response = await runSafeAgent({
      message: body.message,
      userId: body.userId,
      sessionId: body.sessionId,
      useRag: body.useRag,
    });

    res.json({
      ...response,
      traceId: req.traceId,
    });
  } catch (error) {
    next(error);
  }
});

apiRouter.post(
  "/approve-action",
  validateBody(approveActionSchema),
  async (req, res, next) => {
    try {
      const { actionId, userId, approved } = req.body as {
        actionId: string;
        userId: string;
        approved: boolean;
      };

      const result = await resolveApproval(actionId, userId, approved);
      res.json({
        status: result.executed ? "executed" : "rejected",
        action: result.action,
        result: "result" in result ? result.result : undefined,
        traceId: req.traceId,
      });
    } catch (error) {
      next(error);
    }
  }
);

apiRouter.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "safety-guard-ai-backend",
  });
});

apiRouter.get("/audit-logs", (req, res) => {
  const userId = req.query.userId as string | undefined;
  const traceId = req.query.traceId as string | undefined;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

  const logs = getAuditLogs({ userId, traceId, limit });
  res.json({ logs, count: logs.length });
});

apiRouter.get("/usage/:userId", async (req, res, next) => {
  try {
    const tokens = await getTokenUsage(req.params.userId!);
    res.json({ userId: req.params.userId, tokensUsedToday: tokens });
  } catch (error) {
    next(error);
  }
});
