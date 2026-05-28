/**
 * Structured console logger for observability during development and ops.
 * Each log line is JSON-shaped for easy grep / log aggregation.
 */

function format(level, event, meta = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...meta,
  };
  return JSON.stringify(entry);
}

export const logger = {
  info(event, meta) {
    console.log(format("info", event, meta));
  },
  warn(event, meta) {
    console.warn(format("warn", event, meta));
  },
  error(event, meta) {
    console.error(format("error", event, meta));
  },
  debug(event, meta) {
    if (process.env.DEBUG === "true") {
      console.debug(format("debug", event, meta));
    }
  },
};
