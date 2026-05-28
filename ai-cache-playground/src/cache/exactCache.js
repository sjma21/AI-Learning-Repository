import redisClient
  from "./redis.client.js";

const CACHE_PREFIX = "exact:";

// 1 hour cache expiry
const TTL_SECONDS = 60 * 60;

export async function getExactCache(
  hash
) {

  try {

    const key =
      `${CACHE_PREFIX}${hash}`;

    const cached =
      await redisClient.get(key);

    if (!cached) {
      return null;
    }

    return JSON.parse(cached);

  } catch (error) {

    console.error(
      "Cache GET Error:",
      error.message
    );

    return null;
  }
}

export async function setExactCache(
  hash,
  data
) {

  try {

    const key =
      `${CACHE_PREFIX}${hash}`;

    await redisClient.set(
      key,
      JSON.stringify(data),
      {
        EX: TTL_SECONDS,
      }
    );

  } catch (error) {

    console.error(
      "Cache SET Error:",
      error.message
    );
  }
}