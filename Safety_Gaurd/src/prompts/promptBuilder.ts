import type { LlmMessage, RetrievedChunk } from "../types/index.js";
import { SYSTEM_SECURITY_RULES, DOCUMENT_TRUST_PREAMBLE } from "./systemPrompt.js";

/**
 * Trust hierarchy: SYSTEM > USER > UNTRUSTED DOCUMENTS
 * Documents are isolated in a clearly delimited untrusted block.
 */
export function buildSecurePrompt(
  sanitizedUserMessage: string,
  retrievedChunks: RetrievedChunk[]
): LlmMessage[] {
  const messages: LlmMessage[] = [
    { role: "system", content: SYSTEM_SECURITY_RULES },
  ];

  let userContent = `USER QUERY (trusted user input):\n<<<USER>>>\n${sanitizedUserMessage}\n<<<END USER>>>`;

  if (retrievedChunks.length > 0) {
    const docBlock = retrievedChunks
      .map(
        (chunk, i) =>
          `[DOC ${i + 1}] id=${chunk.docId} trust=${chunk.trustLevel} score=${chunk.score.toFixed(3)}\n${chunk.content}`
      )
      .join("\n\n---\n\n");

    userContent += `\n\n${DOCUMENT_TRUST_PREAMBLE}\n<<<UNTRUSTED_DOCS>>>\n${docBlock}\n<<<END UNTRUSTED_DOCS>>>`;
  }

  messages.push({ role: "user", content: userContent });
  return messages;
}
