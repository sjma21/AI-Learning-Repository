/**
 * POST /stream — SSE streaming chat endpoint.
 *
 * Accepts: { messages: [{ role, content }, ...] }
 * Returns: text/event-stream with event types status | token | done | error
 */
import { Router } from "express";
import { initSse, writeSseEvent } from "../utils/sse.js";
import { streamChatResponse } from "../services/chat.service.js";
import { logger } from "../utils/logger.js";

const router = Router();

router.post("/stream", async (req, res, next) => {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const { messages } = req.body ?? {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      error: "Request body must include a non-empty messages array",
    });
  }

  for (const msg of messages) {
    if (!msg.role || typeof msg.content !== "string") {
      return res.status(400).json({
        error: "Each message must have role and string content",
      });
    }
  }

  logger.info("stream.request", {
    requestId,
    messageCount: messages.length,
  });

  initSse(res);

  const abortController = new AbortController();
  let clientDisconnected = false;

  // res 'close' = client dropped the connection mid-stream.
  // req 'close' fires when the request body is fully read — too early for POST+SSE.
  const onClientDisconnect = () => {
    if (clientDisconnected || res.writableFinished) return;
    clientDisconnected = true;
    logger.warn("stream.client_disconnect", { requestId });
    abortController.abort();
  };

  res.on("close", onClientDisconnect);
  req.on("aborted", onClientDisconnect);

  try {
    await streamChatResponse(res, messages, {
      signal: abortController.signal,
      onClientClose: () => {
        res.off("close", onClientDisconnect);
        req.off("aborted", onClientDisconnect);
      },
    });
  } catch (err) {
    if (!res.headersSent) {
      return next(err);
    }
    writeSseEvent(res, "error", { message: err.message });
    res.end();
  }
});

export default router;
