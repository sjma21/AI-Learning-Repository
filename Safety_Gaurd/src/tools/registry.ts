import { v4 as uuidv4 } from "uuid";
import type { RequestContext, ToolExecutionResult, ToolProposal } from "../types/index.js";
import {
  ALLOWED_TOOLS,
  TOOL_RISK_LEVELS,
  TOOL_REQUIRES_APPROVAL,
  TOOL_SCHEMAS,
  type ToolName,
} from "./schemas.js";
import { executeToolImplementation } from "./implementations.js";
import { GuardrailError } from "../utils/errors.js";
import { createPendingAction } from "../services/approvalService.js";
import { writeAuditLog } from "../logging/audit.js";
import { childLogger } from "../logging/logger.js";

/**
 * LLM can only PROPOSE tools — backend validates and executes.
 */
export function validateToolProposal(
  name: string,
  args: unknown
): { valid: true; toolName: ToolName; parsedArgs: unknown } | { valid: false; error: string } {
  if (!ALLOWED_TOOLS.includes(name as ToolName)) {
    return { valid: false, error: `Tool '${name}' is not registered` };
  }

  const toolName = name as ToolName;
  const schema = TOOL_SCHEMAS[toolName];
  const parsed = schema.safeParse(args);

  if (!parsed.success) {
    return { valid: false, error: parsed.error.message };
  }

  return { valid: true, toolName, parsedArgs: parsed.data };
}

export async function processToolProposals(
  proposals: Array<{ name: string; arguments: Record<string, unknown> }>,
  ctx: RequestContext
): Promise<{
  executed: ToolExecutionResult[];
  pendingActionId?: string;
}> {
  const log = childLogger({ traceId: ctx.traceId });
  const executed: ToolExecutionResult[] = [];

  for (const proposal of proposals) {
    const validation = validateToolProposal(proposal.name, proposal.arguments);
    if (!validation.valid) {
      writeAuditLog({
        traceId: ctx.traceId,
        userId: ctx.userId,
        sessionId: ctx.sessionId,
        eventType: "tool_rejected",
        payload: { tool: proposal.name, error: validation.error },
      });
      throw new GuardrailError(
        `Invalid tool proposal: ${validation.error}`,
        "TOOL_VALIDATION_FAILED",
        400
      );
    }

    const toolName = validation.toolName;
    const requiresApproval = TOOL_REQUIRES_APPROVAL[toolName];

    writeAuditLog({
      traceId: ctx.traceId,
      userId: ctx.userId,
      sessionId: ctx.sessionId,
      eventType: "tool_proposed",
      payload: { tool: toolName, requiresApproval },
    });

    if (requiresApproval) {
      const pending = createPendingAction({
        userId: ctx.userId,
        sessionId: ctx.sessionId,
        traceId: ctx.traceId,
        toolName,
        arguments: validation.parsedArgs as Record<string, unknown>,
        riskLevel: TOOL_RISK_LEVELS[toolName],
      });

      writeAuditLog({
        traceId: ctx.traceId,
        userId: ctx.userId,
        sessionId: ctx.sessionId,
        eventType: "approval_requested",
        payload: { actionId: pending.id, tool: toolName },
      });

      return { executed, pendingActionId: pending.id };
    }

    const result = await executeToolSafely(toolName, validation.parsedArgs, ctx);
    executed.push(result);
    log.info({ tool: toolName }, "Tool executed");
  }

  return { executed };
}

export async function executeToolSafely(
  toolName: ToolName,
  args: unknown,
  ctx: RequestContext
): Promise<ToolExecutionResult> {
  try {
    const output = await executeToolImplementation(toolName, args);
    writeAuditLog({
      traceId: ctx.traceId,
      userId: ctx.userId,
      sessionId: ctx.sessionId,
      eventType: "tool_executed",
      payload: { tool: toolName },
    });
    return { toolName, success: true, output };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { toolName, success: false, output: null, error: message };
  }
}

export function buildToolProposal(
  name: ToolName,
  args: Record<string, unknown>
): ToolProposal {
  return {
    id: uuidv4(),
    name,
    arguments: args,
    requiresApproval: TOOL_REQUIRES_APPROVAL[name],
    riskLevel: TOOL_RISK_LEVELS[name],
  };
}
