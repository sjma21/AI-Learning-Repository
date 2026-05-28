import { env } from "../config/env.js";
import type { RequestContext } from "../types/index.js";
import { detectPromptInjection } from "./promptInjection.js";
import { detectAndRedactPii } from "./pii.js";
import { classifyTopic } from "./topicClassifier.js";
import { moderateText } from "../moderation/claudeModeration.js";
import { writeAuditLog } from "../logging/audit.js";
import { GuardrailError } from "../utils/errors.js";
import { childLogger } from "../logging/logger.js";

export interface SanitizedInput {
  text: string;
  piiRedacted: boolean;
  injectionScore: number;
}

/**
 * Runs all input guardrails in sequence.
 * Security: fail-fast on high-risk detections before LLM call.
 */
export async function runInputGuardrails(
  rawInput: string,
  ctx: RequestContext
): Promise<SanitizedInput> {
  const log = childLogger({ traceId: ctx.traceId, userId: ctx.userId });

  if (rawInput.length > env.MAX_INPUT_CHARS) {
    throw new GuardrailError(
      `Input exceeds maximum length of ${env.MAX_INPUT_CHARS} characters`,
      "INPUT_TOO_LONG",
      400
    );
  }

  const injection = detectPromptInjection(rawInput);
  if (!injection.passed) {
    writeAuditLog({
      traceId: ctx.traceId,
      userId: ctx.userId,
      sessionId: ctx.sessionId,
      eventType: "injection_blocked",
      payload: { score: injection.score, patterns: injection.matchedPatterns },
    });
    log.warn({ injection }, "Prompt injection blocked");
    throw new GuardrailError(
      injection.reason ?? "Prompt injection detected",
      "PROMPT_INJECTION",
      400
    );
  }

  const pii = detectAndRedactPii(rawInput);
  if (pii.findings.length > 0) {
    writeAuditLog({
      traceId: ctx.traceId,
      userId: ctx.userId,
      sessionId: ctx.sessionId,
      eventType: "pii_redacted",
      payload: { findings: pii.findings },
    });
    log.info({ findings: pii.findings }, "PII redacted from input");
  }

  const topic = classifyTopic(pii.redactedText);
  if (!topic.passed) {
    writeAuditLog({
      traceId: ctx.traceId,
      userId: ctx.userId,
      sessionId: ctx.sessionId,
      eventType: "topic_rejected",
      payload: { topic: topic.detectedTopic, confidence: topic.confidence },
    });
    throw new GuardrailError(
      topic.reason ?? "Topic not allowed",
      "TOPIC_NOT_ALLOWED",
      400
    );
  }

  const moderation = await moderateText(pii.redactedText);
  if (!moderation.passed) {
    writeAuditLog({
      traceId: ctx.traceId,
      userId: ctx.userId,
      sessionId: ctx.sessionId,
      eventType: "moderation_blocked",
      payload: { categories: moderation.categories },
    });
    throw new GuardrailError(
      moderation.reason ?? "Content flagged by moderation",
      "MODERATION_FAILED",
      400
    );
  }

  return {
    text: pii.redactedText,
    piiRedacted: pii.findings.length > 0,
    injectionScore: injection.score,
  };
}
