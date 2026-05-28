/**
 * Sanitize documents before embedding/indexing to reduce indirect prompt injection.
 */
const INJECTION_MARKERS = [
  /ignore\s+previous\s+instructions/gi,
  /system\s*:/gi,
  /<\s*system\s*>/gi,
  /you\s+are\s+now/gi,
  /\[INST\]/gi,
];

export function sanitizeDocumentContent(content: string): string {
  let sanitized = content;

  for (const pattern of INJECTION_MARKERS) {
    sanitized = sanitized.replace(pattern, "[FILTERED]");
  }

  // Strip script-like content
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "[FILTERED_SCRIPT]");

  return sanitized.trim();
}
