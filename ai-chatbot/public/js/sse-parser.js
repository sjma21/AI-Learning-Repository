/**
 * Robust SSE parser for Fetch API streaming bodies.
 *
 * SSE wire format (RFC-inspired):
 *   event: <name>\n
 *   data: <payload>\n
 *   \n                    ← blank line terminates one event
 *
 * Why buffer partial chunks:
 * - TCP may split one SSE event across multiple read() chunks
 * - We accumulate in `buffer` until we see \n\n (event boundary)
 *
 * Malformed chunks: skip lines we can't parse; never throw to caller.
 */

/**
 * @typedef {{ event: string, data: string }} SseEvent
 */

/**
 * Parse accumulated SSE text into discrete events.
 * @param {string} block - text between event boundaries (may include trailing content)
 * @returns {SseEvent[]}
 */
function parseEventBlock(block) {
  const events = [];
  let eventType = "message";
  const dataLines = [];

  const flush = () => {
    if (dataLines.length === 0) return;
    events.push({
      event: eventType,
      data: dataLines.join("\n"),
    });
    dataLines.length = 0;
    eventType = "message";
  };

  for (const line of block.split("\n")) {
    if (!line || line.startsWith(":")) continue;

    if (line.startsWith("event:")) {
      eventType = line.slice(6).trim() || "message";
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  flush();
  return events;
}

/**
 * Create a streaming SSE consumer from a fetch Response body.
 *
 * @param {ReadableStream<Uint8Array>} body
 * @param {(event: SseEvent) => void} onEvent
 * @returns {Promise<void>}
 */
export async function consumeSseStream(body, onEvent) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // Split on SSE event delimiter (double newline)
      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";

      for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed) continue;

        try {
          const events = parseEventBlock(trimmed);
          for (const ev of events) {
            onEvent(ev);
          }
        } catch {
          // Malformed block — skip safely
        }
      }
    }

    // Flush remaining buffer
    if (buffer.trim()) {
      try {
        const events = parseEventBlock(buffer.trim());
        for (const ev of events) {
          onEvent(ev);
        }
      } catch {
        /* ignore */
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Parse `data` field — try JSON, fall back to raw string.
 * @param {string} data
 */
export function parseSseData(data) {
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}
