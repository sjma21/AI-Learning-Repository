import { getPolicyConfig } from "../config/policy.js";
import type { SafetyLevel } from "../types/index.js";
import { env } from "../config/env.js";

export interface PolicyDecision {
  allow: boolean;
  reason?: string;
  appliedPolicies: string[];
}

/**
 * Configurable policy engine abstraction — extend with OPA/Cedar in production.
 */
export class PolicyEngine {
  constructor(private readonly safetyLevel: SafetyLevel = env.SAFETY_LEVEL) {}

  evaluateInput(context: {
    injectionScore: number;
    topicPassed: boolean;
    moderationPassed: boolean;
  }): PolicyDecision {
    const applied: string[] = [];
    const config = getPolicyConfig();

    if (this.safetyLevel === "strict" && context.injectionScore > 0.3) {
      applied.push("strict_injection_threshold");
      return { allow: false, reason: "Elevated injection risk in strict mode", appliedPolicies: applied };
    }

    if (!context.moderationPassed) {
      applied.push("moderation_required");
      return { allow: false, reason: "Moderation policy violation", appliedPolicies: applied };
    }

    if (!context.topicPassed && config.safetyLevel !== "permissive") {
      applied.push("topic_allowlist");
      return { allow: false, reason: "Topic not in allowlist", appliedPolicies: applied };
    }

    applied.push("default_allow");
    return { allow: true, appliedPolicies: applied };
  }
}

export const policyEngine = new PolicyEngine();
