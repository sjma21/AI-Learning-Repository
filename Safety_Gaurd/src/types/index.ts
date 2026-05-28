import type { z } from "zod";

export type SafetyLevel = "strict" | "balanced" | "permissive";

export interface RequestContext {
  traceId: string;
  userId: string;
  sessionId: string;
  startTime: number;
}

export interface GuardrailResult {
  passed: boolean;
  reason?: string;
  code?: string;
  metadata?: Record<string, unknown>;
}

export interface InjectionDetectionResult extends GuardrailResult {
  score: number;
  matchedPatterns: string[];
}

export interface PiiRedactionResult {
  redactedText: string;
  findings: Array<{ type: string; count: number }>;
}

export interface ModerationResult extends GuardrailResult {
  categories?: Record<string, boolean>;
  scores?: Record<string, number>;
}

export interface TopicClassificationResult extends GuardrailResult {
  detectedTopic?: string;
  confidence?: number;
}

export interface Citation {
  docId: string;
  excerpt: string;
  chunkIndex?: number;
}

export interface AgentResponse {
  answer: string;
  confidence: number;
  citations: Citation[];
  toolsUsed: string[];
  traceId: string;
  requiresApproval?: boolean;
  pendingActionId?: string;
}

export interface ToolProposal {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  requiresApproval: boolean;
  riskLevel: "low" | "medium" | "high";
}

export interface ToolExecutionResult {
  toolName: string;
  success: boolean;
  output: unknown;
  error?: string;
}

export interface PendingAction {
  id: string;
  userId: string;
  sessionId: string;
  traceId: string;
  toolName: string;
  arguments: Record<string, unknown>;
  status: "pending" | "approved" | "rejected" | "expired";
  createdAt: Date;
  expiresAt: Date;
  riskLevel: "low" | "medium" | "high";
}

export interface AuditLogEntry {
  id: string;
  traceId: string;
  userId: string;
  sessionId: string;
  eventType: AuditEventType;
  payload: Record<string, unknown>;
  timestamp: Date;
}

export type AuditEventType =
  | "chat_request"
  | "chat_response"
  | "injection_blocked"
  | "moderation_blocked"
  | "pii_redacted"
  | "topic_rejected"
  | "rate_limited"
  | "tool_proposed"
  | "tool_executed"
  | "tool_rejected"
  | "approval_requested"
  | "approval_granted"
  | "approval_rejected"
  | "rag_retrieval"
  | "low_confidence_rejected"
  | "citation_invalid"
  | "output_moderation_blocked"
  | "token_budget_exceeded"
  | "error";

export interface RagDocument {
  id: string;
  ownerId: string;
  content: string;
  trustLevel: "system" | "verified" | "user" | "untrusted";
  topic: string;
  sanitizedContent: string;
  embedding?: number[];
}

export interface RetrievedChunk {
  docId: string;
  content: string;
  score: number;
  trustLevel: RagDocument["trustLevel"];
  ownerId: string;
}

export interface ChatRequest {
  message: string;
  userId: string;
  sessionId: string;
  useRag?: boolean;
}

export interface ApproveActionRequest {
  actionId: string;
  userId: string;
  approved: boolean;
}

export interface LlmMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface PolicyConfig {
  safetyLevel: SafetyLevel;
  confidenceThreshold: number;
  maxInputChars: number;
  maxOutputTokens: number;
  allowedTopics: string[];
  requireCitationsForRag: boolean;
}

export type ZodSchema<T> = z.ZodType<T>;
