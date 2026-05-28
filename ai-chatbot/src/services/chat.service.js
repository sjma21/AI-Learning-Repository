/**
 * Chat streaming service — orchestrates LangChain streaming and SSE emission.
 *
 * Streaming lifecycle:
 * 1. Client POSTs conversation history
 * 2. Service builds LangChain messages (system + history)
 * 3. model.stream() yields AIMessageChunks incrementally
 * 4. Each chunk is written as SSE `token` events
 * 5. On completion → `done` event with stats; on disconnect → abort stream
 *
 * Cancellation lifecycle:
 * - Client AbortController aborts fetch → TCP closes → req 'close' fires
 * - We set aborted flag and break the async iterator loop
 * - LangChain respects AbortSignal when passed to stream()
 */
import {
  AIMessage,
  HumanMessage,
  SystemMessage,
} from "@langchain/core/messages";

import { getChatModel } from "../llm/openrouter.client.js";
import { writeSseEvent } from "../utils/sse.js";
import { logger } from "../utils/logger.js";

/**
 * Convert API message format to LangChain BaseMessage instances.
 * @param {{ role: string, content: string }[]} messages
 */
export function toLangChainMessages(messages) {
  return messages.map((msg) => {
    const content = String(msg.content ?? "");
    switch (msg.role) {
      case "system":
        return new SystemMessage(content);
      case "assistant":
        return new AIMessage(content);
      case "user":
      default:
        return new HumanMessage(content);
    }
  });
}

/**
 * Build full message list with server-side system prompt prepended.
 * @param {{ role: string, content: string }[]} clientMessages
 */
export function buildMessageHistory(clientMessages) {
  const systemPrompt =
    process.env.SYSTEM_PROMPT ||
    "You are a helpful, concise AI assistant.";

  const history = toLangChainMessages(
    clientMessages.filter((m) => m.role !== "system")
  );

  return [new SystemMessage(systemPrompt), ...history];
}

/**
 * Stream LLM response over SSE.
 *
 * @param {import('express').Response} res - Express response (SSE headers already set)
 * @param {{ role: string, content: string }[]} clientMessages
 * @param {{ signal: AbortSignal, onClientClose: () => void }} options
 */
export async function streamChatResponse(res, clientMessages, options) {
  const { signal, onClientClose } = options;
  const startMs = Date.now();
  let tokenCount = 0;
  let fullContent = "";

  const model = getChatModel();
  const lcMessages = buildMessageHistory(clientMessages);

  logger.info("stream.start", {
    messageCount: lcMessages.length,
    model: process.env.OPENROUTER_MODEL,
  });

  writeSseEvent(res, "status", { phase: "thinking" });

  try {
    const stream = await model.stream(lcMessages, {
      signal,
    });

    writeSseEvent(res, "status", { phase: "streaming" });

    for await (const chunk of stream) {
      if (signal.aborted) {
        logger.warn("stream.aborted_mid_loop", { tokenCount });
        break;
      }

      const text =
        typeof chunk.content === "string"
          ? chunk.content
          : Array.isArray(chunk.content)
            ? chunk.content
                .filter((p) => p.type === "text")
                .map((p) => p.text)
                .join("")
            : "";

      if (!text) continue;

      tokenCount += 1;
      fullContent += text;

      if (signal.aborted || res.writableEnded) break;
      writeSseEvent(res, "token", { content: text });
    }

    const latencyMs = Date.now() - startMs;

    if (signal.aborted) {
      writeSseEvent(res, "done", {
        cancelled: true,
        tokenCount,
        latencyMs,
      });
      logger.info("stream.cancelled", { tokenCount, latencyMs });
    } else {
      writeSseEvent(res, "done", {
        cancelled: false,
        tokenCount,
        latencyMs,
        // Approximate char count; LangSmith shows precise token usage on the trace
        contentLength: fullContent.length,
      });
      logger.info("stream.complete", {
        tokenCount,
        latencyMs,
        contentLength: fullContent.length,
      });
    }
  } catch (err) {
    if (signal.aborted || err.name === "AbortError") {
      logger.info("stream.aborted_error", { message: err.message });
      return;
    }

    logger.error("stream.error", {
      message: err.message,
      latencyMs: Date.now() - startMs,
    });

    writeSseEvent(res, "error", {
      message: err.message || "Stream failed",
    });
  } finally {
    onClientClose?.();
    if (!res.writableEnded) {
      res.end();
    }
    logger.info("stream.end", {
      durationMs: Date.now() - startMs,
      tokenCount,
    });
  }
}
