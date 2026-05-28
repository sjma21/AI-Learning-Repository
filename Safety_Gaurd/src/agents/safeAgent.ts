import { v4 as uuidv4 } from "uuid";
import type { AgentResponse, ChatRequest, RequestContext } from "../types/index.js";
import { runInputGuardrails } from "../security/inputGuardrails.js";
import { runOutputGuardrails } from "../security/outputGuardrails.js";
import { buildSecurePrompt } from "../prompts/promptBuilder.js";
import { retrieveDocuments, seedDocuments } from "../rag/vectorStore.js";
import { callLlm } from "../services/llmService.js";
import { processToolProposals } from "../tools/registry.js";
import { checkTokenBudget, trackTokenUsage } from "../utils/costTracker.js";
import { writeAuditLog } from "../logging/audit.js";
import { childLogger } from "../logging/logger.js";
import { traceGeneration, recordSpan } from "../services/langfuse.js";
import { ApprovalRequiredError } from "../utils/errors.js";

const MAX_AGENT_ITERATIONS = 3;

/**
 * Safe agent loop — enforces full guardrail pipeline.
 *
 * User Input → Input Guardrails → Moderation → Injection → Prompt Builder
 * → LLM → Tool Proposal → Validation → Approval → Execution
 * → Output Validation → Output Moderation → Response
 */
export async function runSafeAgent(request: ChatRequest): Promise<AgentResponse> {
  seedDocuments();

  const ctx: RequestContext = {
    traceId: uuidv4(),
    userId: request.userId,
    sessionId: request.sessionId,
    startTime: Date.now(),
  };

  const log = childLogger({ traceId: ctx.traceId, userId: ctx.userId });

  writeAuditLog({
    traceId: ctx.traceId,
    userId: ctx.userId,
    sessionId: ctx.sessionId,
    eventType: "chat_request",
    payload: { messageLength: request.message.length, useRag: request.useRag },
  });

  await checkTokenBudget(ctx.userId);

  const sanitized = await runInputGuardrails(request.message, ctx);
  recordSpan("input_guardrails", { passed: 1 });

  const retrievedChunks = request.useRag
    ? retrieveDocuments(sanitized.text, ctx.userId)
    : [];

  if (retrievedChunks.length > 0) {
    writeAuditLog({
      traceId: ctx.traceId,
      userId: ctx.userId,
      sessionId: ctx.sessionId,
      eventType: "rag_retrieval",
      payload: { count: retrievedChunks.length, docIds: retrievedChunks.map((c) => c.docId) },
    });
  }

  const messages = buildSecurePrompt(sanitized.text, retrievedChunks);
  let toolContext = "";
  let iterations = 0;
  let llmResult = await callLlm(messages);

  await trackTokenUsage(ctx.userId, llmResult.usage.totalTokens);

  traceGeneration({
    traceId: ctx.traceId,
    name: "llm_planning",
    input: messages,
    output: llmResult.content,
    metadata: { tokens: llmResult.usage },
  });

  while (llmResult.toolCalls.length > 0 && iterations < MAX_AGENT_ITERATIONS) {
    iterations += 1;

    const { executed, pendingActionId } = await processToolProposals(
      llmResult.toolCalls,
      ctx
    );

    if (pendingActionId) {
      throw new ApprovalRequiredError(
        "High-risk action requires human approval",
        pendingActionId
      );
    }

    toolContext = executed
      .map((r) => `Tool ${r.toolName}: ${JSON.stringify(r.output)}`)
      .join("\n");

    const followUp = [
      ...messages,
      { role: "assistant" as const, content: llmResult.content },
      {
        role: "user" as const,
        content: `TOOL RESULTS (trusted backend execution):\n${toolContext}\n\nProvide final JSON response.`,
      },
    ];

    llmResult = await callLlm(followUp);
    await trackTokenUsage(ctx.userId, llmResult.usage.totalTokens);
  }

  if (iterations >= MAX_AGENT_ITERATIONS) {
    log.warn("Agent loop iteration limit reached");
  }

  let parsedOutput: unknown;
  try {
    parsedOutput = JSON.parse(llmResult.content);
  } catch {
    parsedOutput = {
      answer: llmResult.content,
      confidence: 0.5,
      citations: [],
      toolsUsed: llmResult.toolCalls.map((t) => t.name),
    };
  }

  const response = await runOutputGuardrails(
    parsedOutput,
    ctx,
    retrievedChunks,
    Boolean(request.useRag)
  );

  const latencyMs = Date.now() - ctx.startTime;
  log.info({ latencyMs, tokens: llmResult.usage.totalTokens }, "Agent completed");

  writeAuditLog({
    traceId: ctx.traceId,
    userId: ctx.userId,
    sessionId: ctx.sessionId,
    eventType: "chat_response",
    payload: { latencyMs, confidence: response.confidence },
  });

  traceGeneration({
    traceId: ctx.traceId,
    name: "final_response",
    input: request.message,
    output: response,
    metadata: { latencyMs },
  });

  return response;
}
