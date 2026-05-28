import redisClient
  from "./redis.client.js";

import {
  cosineSimilarity,
} from "../utils/similarity.js";

const SEMANTIC_PREFIX =
  "semantic:";

const SIMILARITY_THRESHOLD =
  0.75;

const TTL_SECONDS =
  60 * 60;

export async function searchSemanticCache(
  queryEmbedding
) {

  try {

    const keys =
      await redisClient.keys(
        `${SEMANTIC_PREFIX}*`
      );

    let bestMatch = null;

    let bestScore = 0;

    for (const key of keys) {

      const cached =
        await redisClient.get(key);

      if (!cached) continue;

      const parsed =
        JSON.parse(cached);

      const similarity =
        cosineSimilarity(
          queryEmbedding,
          parsed.embedding
        );

      console.log({
        cachedPrompt: parsed.prompt,
        similarity,
      });

      if (
        similarity >
        bestScore
      ) {

        bestScore =
          similarity;

        bestMatch =
          parsed;
      }
    }

    if (
      bestScore >=
      SIMILARITY_THRESHOLD
    ) {

      return {
        hit: true,

        similarity:
          bestScore,

        data:
          bestMatch,
      };
    }

    return {
      hit: false,
    };

  } catch (error) {

    console.error(
      "Semantic Cache Error:",
      error.message
    );

    return {
      hit: false,
    };
  }
}

export async function storeSemanticCache(
  hash,
  data
) {

  try {

    const key =
      `${SEMANTIC_PREFIX}${hash}`;

    await redisClient.set(
      key,
      JSON.stringify(data),
      {
        EX: TTL_SECONDS,
      }
    );

  } catch (error) {

    console.error(
      "Semantic Store Error:",
      error.message
    );
  }
}