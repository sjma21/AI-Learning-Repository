import { z } from "zod";

export const chatRequestSchema = z.object({
  message: z.string().min(1).max(8000),
  userId: z.string().min(1).max(128),
  sessionId: z.string().min(1).max(128),
  useRag: z.boolean().optional().default(true),
});

export const approveActionSchema = z.object({
  actionId: z.string().uuid(),
  userId: z.string().min(1).max(128),
  approved: z.boolean(),
});

export const citationSchema = z.object({
  docId: z.string(),
  excerpt: z.string().min(1).max(500),
  chunkIndex: z.number().int().optional(),
});

export const toolProposalSchema = z.object({
  name: z.string(),
  arguments: z.record(z.unknown()),
  requiresApproval: z.boolean().optional(),
});

export const agentResponseSchema = z.object({
  answer: z.string().min(1),
  confidence: z.number().min(0).max(1),
  citations: z.array(citationSchema).default([]),
  toolsUsed: z.array(z.string()).optional().default([]),
  toolProposals: z.array(toolProposalSchema).optional().default([]),
});

export const llmToolCallSchema = z.object({
  name: z.enum(["weather", "search", "calculator", "send_email", "delete_data"]),
  arguments: z.record(z.unknown()),
});
