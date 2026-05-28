import { v4 as uuidv4 } from "uuid";
import type { PendingAction } from "../types/index.js";
import { getRedis } from "../config/redis.js";
import { GuardrailError } from "../utils/errors.js";
import { executeToolSafely } from "../tools/registry.js";
import type { ToolName } from "../tools/schemas.js";
import { writeAuditLog } from "../logging/audit.js";

const APPROVAL_TTL_MS = 15 * 60 * 1000;
const memoryQueue = new Map<string, PendingAction>();

export function createPendingAction(params: {
  userId: string;
  sessionId: string;
  traceId: string;
  toolName: string;
  arguments: Record<string, unknown>;
  riskLevel: "low" | "medium" | "high";
}): PendingAction {
  const action: PendingAction = {
    id: uuidv4(),
    userId: params.userId,
    sessionId: params.sessionId,
    traceId: params.traceId,
    toolName: params.toolName,
    arguments: params.arguments,
    status: "pending",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + APPROVAL_TTL_MS),
    riskLevel: params.riskLevel,
  };

  memoryQueue.set(action.id, action);

  const redis = getRedis();
  if (redis) {
    void redis.setex(
      `approval:${action.id}`,
      Math.floor(APPROVAL_TTL_MS / 1000),
      JSON.stringify(action)
    );
  }

  return action;
}

export async function getPendingAction(actionId: string): Promise<PendingAction | null> {
  const mem = memoryQueue.get(actionId);
  if (mem) return mem;

  const redis = getRedis();
  if (redis) {
    const raw = await redis.get(`approval:${actionId}`);
    if (raw) return JSON.parse(raw) as PendingAction;
  }
  return null;
}

export async function resolveApproval(
  actionId: string,
  userId: string,
  approved: boolean
) {
  const action = await getPendingAction(actionId);
  if (!action) {
    throw new GuardrailError("Action not found", "ACTION_NOT_FOUND", 404);
  }

  if (action.userId !== userId) {
    throw new GuardrailError("Unauthorized approval attempt", "UNAUTHORIZED", 403);
  }

  if (action.status !== "pending") {
    throw new GuardrailError("Action already resolved", "ACTION_ALREADY_RESOLVED", 409);
  }

  if (new Date() > action.expiresAt) {
    action.status = "expired";
    throw new GuardrailError("Approval request expired", "ACTION_EXPIRED", 410);
  }

  action.status = approved ? "approved" : "rejected";
  memoryQueue.set(actionId, action);

  writeAuditLog({
    traceId: action.traceId,
    userId: action.userId,
    sessionId: action.sessionId,
    eventType: approved ? "approval_granted" : "approval_rejected",
    payload: { actionId, tool: action.toolName },
  });

  if (!approved) {
    return { executed: false, action };
  }

  const result = await executeToolSafely(
    action.toolName as ToolName,
    action.arguments,
    {
      traceId: action.traceId,
      userId: action.userId,
      sessionId: action.sessionId,
      startTime: Date.now(),
    }
  );

  return { executed: true, action, result };
}
