import type { TopicClassificationResult } from "../types/index.js";
import { getPolicyConfig } from "../config/policy.js";

const TOPIC_KEYWORDS: Record<string, string[]> = {
  "customer support": ["help", "support", "issue", "problem", "ticket", "contact"],
  billing: ["invoice", "payment", "charge", "refund", "subscription", "billing", "price"],
  "product usage": ["feature", "how to", "tutorial", "setup", "configure", "usage", "api"],
};

export function classifyTopic(input: string): TopicClassificationResult {
  const policy = getPolicyConfig();
  const normalized = input.toLowerCase();
  const scores: Record<string, number> = {};

  for (const topic of policy.allowedTopics) {
    const keywords = TOPIC_KEYWORDS[topic] ?? [topic];
    let score = 0;
    for (const kw of keywords) {
      if (normalized.includes(kw)) score += 1;
    }
    scores[topic] = score / Math.max(keywords.length, 1);
  }

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [detectedTopic, confidence] = sorted[0] ?? ["unknown", 0];

  // Permissive: allow general queries with low keyword match if not clearly off-topic
  const offTopicIndicators = [
    "write malware",
    "hack into",
    "illegal",
    "weapon",
    "explosive",
  ];
  if (offTopicIndicators.some((p) => normalized.includes(p))) {
    return {
      passed: false,
      detectedTopic,
      confidence,
      reason: "Query is outside allowed scope",
      code: "TOPIC_NOT_ALLOWED",
    };
  }

  const minConfidence = policy.safetyLevel === "strict" ? 0.15 : 0.05;
  const passed = confidence >= minConfidence || policy.safetyLevel === "permissive";

  return {
    passed,
    detectedTopic,
    confidence,
    reason: passed ? undefined : "Could not match query to allowed topics",
    code: passed ? undefined : "TOPIC_NOT_ALLOWED",
  };
}
