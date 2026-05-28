/**
 * Server-Sent Events (SSE) helpers.
 *
 * SSE flow:
 * 1. Server sets Content-Type: text/event-stream
 * 2. Each logical event is one or more lines ending with a blank line (\n\n)
 * 3. Optional `event:` names the event type; `data:` carries payload (often JSON)
 *
 * Example on the wire:
 *   event: token
 *   data: {"content":"hello"}
 *
 * The double newline flushes one event to the client parser.
 */

/**
 * Write a named SSE event to the response.
 * @param {import('express').Response} res
 * @param {string} event - event type (status | token | done | error)
 * @param {string|object} data - payload; objects are JSON-stringified
 */
export function writeSseEvent(res, event, data) {
  const payload =
    typeof data === "string" ? data : JSON.stringify(data);

  res.write(`event: ${event}\n`);
  res.write(`data: ${payload}\n\n`);

  // Flush immediately when compression middleware isn't used
  if (typeof res.flush === "function") {
    res.flush();
  }
}

/**
 * Initialize SSE response headers. Call once before streaming.
 * @param {import('express').Response} res
 */
export function initSse(res) {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // disable nginx buffering if proxied

  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }
}
