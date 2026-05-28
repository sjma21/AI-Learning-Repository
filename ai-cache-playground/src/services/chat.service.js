import llm from "../llm/openrouter.client.js";

import {
  normalizePrompt,
  hashPrompt,
} from "../utils/hashing.js";

import {
  getExactCache,
  setExactCache,
} from "../cache/exactCache.js";

import {
  searchSemanticCache,
  storeSemanticCache,
} from "../cache/semanticCache.js";

import { generateEmbedding } from "../embeddings/embeddings.service.js";

import {
  recordExactHit,
  recordSemanticHit,
  recordMiss,
  cacheMetrics,
} from "../cache/cacheMetrics.js";

import {
    buildPrompt,
  } from "../prompts/promptBuilder.js";
  
  import {
    SYSTEM_PROMPT,
  } from "../prompts/systemPrompt.js";
  
  import {
    calculatePromptMetrics,
  } from "../prompts/promptMetrics.js";

export async function generateChatResponse(
  prompt
) {

  const startTime = Date.now();

  // normalize prompt
  const normalizedPrompt =
    normalizePrompt(prompt);

  // deterministic hash
  const hash =
    hashPrompt(normalizedPrompt);

  const messages =
    buildPrompt(prompt);

  const promptMetrics =
    calculatePromptMetrics(
      SYSTEM_PROMPT,
      prompt
    );

  console.log(
    "Prompt Metrics:",
    promptMetrics
  );

  // try exact cache first
  const cached =
    await getExactCache(hash);

  // CACHE HIT
  if (cached) {

    recordExactHit()

    return {
      response:
        cached.response,

      cache: "exact-hit",

      latency:
        Date.now() - startTime,

      metrics:
        cacheMetrics,

      promptMetrics,
    };
  }

  // Exact-cache miss
  recordMiss();

  console.log(
    "Checking semantic cache..."
  );

  // generate embedding
  const embedding =
    await generateEmbedding(
      normalizedPrompt
    );

  // semantic lookup
  const semanticResult =
    await searchSemanticCache(
      embedding
    );

  // SEMANTIC HIT
  if (semanticResult.hit) {
    recordSemanticHit();

    console.log(
      "Semantic cache HIT"
    );

    return {
      response:
        semanticResult.data.response,

      cache: "semantic-hit",

      similarity:
        semanticResult.similarity,

      latency:
        Date.now() - startTime,

      metrics:
        cacheMetrics,

      promptMetrics,
    };
  }

  console.log(
    "Cache MISS → Calling LLM"
  );

  const response =
    await llm.invoke(messages);

  const finalResponse =
    response.content;

  // store in Redis
  await setExactCache(hash, {
    response: finalResponse,

    createdAt:
      new Date().toISOString(),
  });

  await storeSemanticCache(
    hash,
    {
      prompt:
        normalizedPrompt,

      embedding,

      response:
        finalResponse,

      createdAt:
        new Date().toISOString(),
    }
  );

  return {
    response: finalResponse,

    cache: "miss",

    latency:
      Date.now() - startTime,

    metrics:
      cacheMetrics,

    promptMetrics,
  };
}