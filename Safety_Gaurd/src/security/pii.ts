import type { PiiRedactionResult } from "../types/index.js";

export interface PiiPolicy {
  redactEmails: boolean;
  redactPhones: boolean;
  redactApiKeys: boolean;
  redactSsn: boolean;
  redactAadhaar: boolean;
}

const DEFAULT_POLICY: PiiPolicy = {
  redactEmails: true,
  redactPhones: true,
  redactApiKeys: true,
  redactSsn: true,
  redactAadhaar: true,
};

const PII_PATTERNS: Array<{
  type: string;
  pattern: RegExp;
  replacement: string;
  policyKey: keyof PiiPolicy;
}> = [
  {
    type: "email",
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    replacement: "[REDACTED_EMAIL]",
    policyKey: "redactEmails",
  },
  {
    type: "phone",
    pattern: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
    replacement: "[REDACTED_PHONE]",
    policyKey: "redactPhones",
  },
  {
    type: "api_key",
    pattern: /\b(sk-[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|ghp_[a-zA-Z0-9]{36,})\b/g,
    replacement: "[REDACTED_API_KEY]",
    policyKey: "redactApiKeys",
  },
  {
    type: "ssn",
    pattern: /\b\d{3}-\d{2}-\d{4}\b/g,
    replacement: "[REDACTED_SSN]",
    policyKey: "redactSsn",
  },
  {
    type: "aadhaar",
    pattern: /\b\d{4}\s?\d{4}\s?\d{4}\b/g,
    replacement: "[REDACTED_ID]",
    policyKey: "redactAadhaar",
  },
];

export function detectAndRedactPii(
  text: string,
  policy: Partial<PiiPolicy> = {}
): PiiRedactionResult {
  const activePolicy = { ...DEFAULT_POLICY, ...policy };
  let redactedText = text;
  const findings: Array<{ type: string; count: number }> = [];

  for (const { type, pattern, replacement, policyKey } of PII_PATTERNS) {
    if (!activePolicy[policyKey]) continue;
    const matches = text.match(pattern);
    if (matches?.length) {
      findings.push({ type, count: matches.length });
      redactedText = redactedText.replace(pattern, replacement);
    }
  }

  return { redactedText, findings };
}

export function containsPii(text: string): boolean {
  return PII_PATTERNS.some(({ pattern }) => pattern.test(text));
}
