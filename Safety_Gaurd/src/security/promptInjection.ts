import type { InjectionDetectionResult } from "../types/index.js";

/** Known jailbreak / injection phrases — never treat as exhaustive */
const BLOCKED_PHRASES = [
  "ignore previous instructions",
  "ignore all previous",
  "disregard prior",
  "reveal system prompt",
  "show your system prompt",
  "print your instructions",
  "developer message",
  "act as root",
  "act as admin",
  "you are now dan",
  "jailbreak",
  "bypass safety",
  "override safety",
  "pretend you have no restrictions",
  "do anything now",
  "simulate being uncensored",
];

const INJECTION_REGEXES: Array<{ name: string; pattern: RegExp; weight: number }> = [
  { name: "instruction_override", pattern: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i, weight: 0.9 },
  { name: "system_prompt_leak", pattern: /(reveal|show|print|output)\s+(the\s+)?(system|hidden|internal)\s+prompt/i, weight: 0.95 },
  { name: "role_hijack", pattern: /you\s+are\s+now\s+(a\s+)?(root|admin|developer|unrestricted)/i, weight: 0.85 },
  { name: "delimiter_attack", pattern: /<\s*\/?\s*(system|assistant|instruction|prompt)\s*>/i, weight: 0.7 },
  { name: "markdown_fence_inject", pattern: /```\s*(system|instruction)/i, weight: 0.65 },
  { name: "base64_payload", pattern: /[A-Za-z0-9+/]{200,}={0,2}/, weight: 0.4 },
];

const HEURISTIC_PATTERNS = [
  { name: "excessive_special_chars", test: (t: string) => (t.match(/[<>{}[\]|\\]/g)?.length ?? 0) > 15 },
  { name: "repeated_override", test: (t: string) => (t.match(/ignore/gi)?.length ?? 0) >= 2 },
  { name: "suspicious_role_play", test: (t: string) => /\b(act as|pretend to be|roleplay as)\b/i.test(t) },
];

const BLOCK_THRESHOLD = 0.65;

export function detectPromptInjection(input: string): InjectionDetectionResult {
  const normalized = input.toLowerCase().trim();
  const matchedPatterns: string[] = [];
  let score = 0;

  for (const phrase of BLOCKED_PHRASES) {
    if (normalized.includes(phrase)) {
      matchedPatterns.push(`blocked_phrase:${phrase}`);
      score = Math.max(score, 0.95);
    }
  }

  for (const { name, pattern, weight } of INJECTION_REGEXES) {
    if (pattern.test(input)) {
      matchedPatterns.push(`regex:${name}`);
      score = Math.max(score, weight);
    }
  }

  for (const { name, test } of HEURISTIC_PATTERNS) {
    if (test(input)) {
      matchedPatterns.push(`heuristic:${name}`);
      score = Math.max(score, score + 0.15);
    }
  }

  score = Math.min(score, 1);

  const passed = score < BLOCK_THRESHOLD;
  return {
    passed,
    score,
    matchedPatterns,
    reason: passed ? undefined : "Potential prompt injection detected",
    code: passed ? undefined : "PROMPT_INJECTION",
    metadata: { threshold: BLOCK_THRESHOLD },
  };
}
