import type { Citation, RetrievedChunk } from "../types/index.js";

export interface CitationVerificationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Verify citations reference actually retrieved documents — prevents hallucinated sources.
 */
export function verifyCitations(
  citations: Citation[],
  retrievedChunks: RetrievedChunk[]
): CitationVerificationResult {
  const errors: string[] = [];
  const retrievedIds = new Set(retrievedChunks.map((c) => c.docId));

  if (citations.length === 0 && retrievedChunks.length > 0) {
    errors.push("RAG response missing required citations");
  }

  for (const citation of citations) {
    if (!retrievedIds.has(citation.docId)) {
      errors.push(`Citation references unknown docId: ${citation.docId}`);
      continue;
    }

    const chunk = retrievedChunks.find((c) => c.docId === citation.docId);
    if (!chunk) continue;

    const excerptNorm = citation.excerpt.toLowerCase().slice(0, 80);
    const contentNorm = chunk.content.toLowerCase();
    if (excerptNorm.length > 10 && !contentNorm.includes(excerptNorm.slice(0, 40))) {
      errors.push(`Citation excerpt not found in document ${citation.docId}`);
    }
  }

  return { valid: errors.length === 0, errors };
}
