import { env, getAllowedTopics } from "./env.js";
import type { PolicyConfig, SafetyLevel } from "../types/index.js";

const SAFETY_PRESETS: Record<
  SafetyLevel,
  Pick<PolicyConfig, "confidenceThreshold" | "requireCitationsForRag">
> = {
  strict: { confidenceThreshold: 0.75, requireCitationsForRag: true },
  balanced: { confidenceThreshold: 0.65, requireCitationsForRag: true },
  permissive: { confidenceThreshold: 0.5, requireCitationsForRag: false },
};

export function getPolicyConfig(): PolicyConfig {
  const preset = SAFETY_PRESETS[env.SAFETY_LEVEL];
  return {
    safetyLevel: env.SAFETY_LEVEL,
    confidenceThreshold: Math.max(env.CONFIDENCE_THRESHOLD, preset.confidenceThreshold),
    maxInputChars: env.MAX_INPUT_CHARS,
    maxOutputTokens: env.MAX_OUTPUT_TOKENS,
    allowedTopics: getAllowedTopics(),
    requireCitationsForRag: preset.requireCitationsForRag,
  };
}
