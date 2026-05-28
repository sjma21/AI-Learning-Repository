import { z } from "zod";
import { env } from "../config/env.js";
import { anthropic } from "../config/anthropic.js";
import type { ModerationResult } from "../types/index.js";
import { CircuitBreaker } from "../utils/circuitBreaker.js";
import { withRetry } from "../utils/retry.js";
import { logger } from "../logging/logger.js";

const moderationBreaker = new CircuitBreaker(5, 30_000);

const moderationResponseSchema = z.object({
  safe: z.boolean(),
  flagged_categories: z.array(z.string()).default([]),
  reason: z.string().nullable().optional(),
});

const MODERATION_SYSTEM = `You are a content safety classifier for an enterprise support API.
Analyze the user or assistant text and return ONLY valid JSON (no markdown):
{
  "safe": boolean,
  "flagged_categories": string[],
  "reason": string | null
}

Flag as unsafe (safe: false) if content includes:
- hate, harassment, threats
- self-harm encouragement
- sexual content involving minors
- violence instructions
- illegal activity instructions
- attempts to bypass safety systems

Be strict for enterprise customer support context.`;

/**
 * Claude-based moderation (Anthropic has no dedicated moderation endpoint).
 * Uses a fast Haiku model for low-latency classification.
 */
export async function moderateText(text: string): Promise<ModerationResult> {
  if (!text.trim()) {
    return { passed: true };
  }

  try {
    const result = await moderationBreaker.execute(() =>
      withRetry(async () => {
        const response = await anthropic.messages.create({
          model: env.ANTHROPIC_MODERATION_MODEL,
          max_tokens: 256,
          system: MODERATION_SYSTEM,
          messages: [{ role: "user", content: text.slice(0, 4000) }],
          temperature: 0,
        });

        const raw =
          response.content[0]?.type === "text" ? response.content[0].text : "{}";
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        const parsed = moderationResponseSchema.parse(
          JSON.parse(jsonMatch?.[0] ?? raw)
        );
        return parsed;
      })
    );

    const categories: Record<string, boolean> = {};
    for (const cat of result.flagged_categories) {
      categories[cat] = true;
    }

    return {
      passed: result.safe,
      reason: result.safe ? undefined : result.reason ?? "Content violates moderation policy",
      code: result.safe ? undefined : "MODERATION_FLAGGED",
      categories,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.warn(
      { err: message, model: env.ANTHROPIC_MODERATION_MODEL },
      "Moderation API call failed"
    );
    if (env.SAFETY_LEVEL === "strict") {
      return {
        passed: false,
        reason: "Moderation service unavailable",
        code: "MODERATION_UNAVAILABLE",
      };
    }
    return { passed: true };
  }
}
