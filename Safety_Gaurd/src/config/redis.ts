import Redis from "ioredis";
import { env } from "./env.js";
import { logger } from "../logging/logger.js";

let redis: Redis | null = null;
let redisReady = false;

export function isRedisReady(): boolean {
  return redisReady && redis !== null;
}

export function getRedis(): Redis | null {
  if (!env.REDIS_ENABLED || !redisReady) return null;
  return redis;
}

function createClient(): Redis {
  return new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
    enableOfflineQueue: true,
  });
}

/** Connect Redis before any store (rate limiter, etc.) uses it. */
export async function connectRedis(): Promise<boolean> {
  if (!env.REDIS_ENABLED) {
    redisReady = false;
    return false;
  }

  if (redisReady && redis) {
    return true;
  }

  const client = redis ?? createClient();
  redis = client;

  client.removeAllListeners("error");
  client.on("error", (err) => {
    logger.warn({ err: err.message }, "Redis connection error");
  });

  try {
    if (client.status === "wait") {
      await client.connect();
    } else if (client.status === "connecting") {
      await new Promise<void>((resolve, reject) => {
        client.once("ready", () => resolve());
        client.once("error", reject);
      });
    }

    await client.ping();
    redisReady = true;
    logger.info("Redis connected");
    return true;
  } catch (err) {
    logger.warn({ err }, "Redis unavailable — falling back to in-memory stores");
    redisReady = false;
    try {
      if (client.status !== "end") {
        client.disconnect();
      }
    } catch {
      /* ignore cleanup errors */
    }
    redis = null;
    return false;
  }
}

export async function disconnectRedis(): Promise<void> {
  redisReady = false;
  if (redis) {
    try {
      await redis.quit();
    } catch {
      redis.disconnect();
    }
    redis = null;
  }
}
