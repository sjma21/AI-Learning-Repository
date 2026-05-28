import { env } from "../config/env.js";
import { logger } from "../logging/logger.js";

/**
 * Optional Langfuse observability hooks.
 * When disabled, events are logged locally for audit correlation.
 */
export function traceGeneration(event: {
  traceId: string;
  name: string;
  input: unknown;
  output?: unknown;
  metadata?: Record<string, unknown>;
}): void {
  if (!env.LANGFUSE_ENABLED) {
    logger.debug({ ...event }, "langfuse_trace_skipped");
    return;
  }

  // Production: POST to Langfuse ingestion API
  logger.info(
    {
      traceId: event.traceId,
      span: event.name,
      langfuse: true,
    },
    "langfuse_trace"
  );
}

/** OpenTelemetry hook placeholder — wire @opentelemetry/sdk-node in production */
export function recordSpan(
  name: string,
  attributes: Record<string, string | number>
): void {
  logger.debug({ span: name, ...attributes }, "otel_span");
}
