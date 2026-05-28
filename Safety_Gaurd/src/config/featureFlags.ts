import { env } from "./env.js";

export const featureFlags = {
  ragEnabled: true,
  toolCallingEnabled: true,
  humanApprovalGates: true,
  outputCitationRequired: env.SAFETY_LEVEL !== "permissive",
  langfuseTracing: env.LANGFUSE_ENABLED,
  redisRateLimit: env.REDIS_ENABLED,
} as const;

export type FeatureFlag = keyof typeof featureFlags;

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return featureFlags[flag];
}
