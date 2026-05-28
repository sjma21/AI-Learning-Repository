import type { AgentResponse, Citation, RequestContext, RetrievedChunk } from "../types/index.js";
import { getPolicyConfig } from "../config/policy.js";
import { moderateText } from "../moderation/claudeModeration.js";
import { agentResponseSchema } from "../validators/schemas.js";
import { writeAuditLog } from "../logging/audit.js";
import { GuardrailError } from "../utils/errors.js";
import { verifyCitations } from "../rag/citationVerifier.js";

export async function runOutputGuardrails(
  rawOutput: unknown,
  ctx: RequestContext,
  retrievedChunks: RetrievedChunk[],
  usedRag: boolean
): Promise<AgentResponse> {
  const parsed = agentResponseSchema.safeParse(rawOutput);
  if (!parsed.success) {
    throw new GuardrailError(
      `Invalid model output schema: ${parsed.error.message}`,
      "OUTPUT_SCHEMA_INVALID",
      500
    );
  }

  const response = parsed.data;
  const policy = getPolicyConfig();

  if (response.confidence < policy.confidenceThreshold) {
    writeAuditLog({
      traceId: ctx.traceId,
      userId: ctx.userId,
      sessionId: ctx.sessionId,
      eventType: "low_confidence_rejected",
      payload: { confidence: response.confidence, threshold: policy.confidenceThreshold },
    });
    throw new GuardrailError(
      "Response confidence below threshold",
      "LOW_CONFIDENCE",
      422
    );
  }

  if (usedRag && policy.requireCitationsForRag) {
    const citationCheck = verifyCitations(
      response.citations as Citation[],
      retrievedChunks
    );
    if (!citationCheck.valid) {
      writeAuditLog({
        traceId: ctx.traceId,
        userId: ctx.userId,
        sessionId: ctx.sessionId,
        eventType: "citation_invalid",
        payload: { errors: citationCheck.errors },
      });
      throw new GuardrailError(
        "Citations could not be verified against retrieved documents",
        "CITATION_INVALID",
        422
      );
    }
  }

  const moderation = await moderateText(response.answer);
  if (!moderation.passed) {
    writeAuditLog({
      traceId: ctx.traceId,
      userId: ctx.userId,
      sessionId: ctx.sessionId,
      eventType: "output_moderation_blocked",
      payload: { categories: moderation.categories },
    });
    throw new GuardrailError(
      "Generated response failed output moderation",
      "OUTPUT_MODERATION_FAILED",
      422
    );
  }

  return {
    answer: response.answer,
    confidence: response.confidence,
    citations: response.citations,
    toolsUsed: response.toolsUsed ?? [],
    traceId: ctx.traceId,
  };
}
