import rateLimit, { type RateLimitRequestHandler } from "express-rate-limit";
import { RedisStore, type RedisReply } from "rate-limit-redis";
import type { Redis } from "ioredis";
import { env } from "../config/env.js";
import { writeAuditLog } from "../logging/audit.js";

function createRedisStore(client: Redis): RedisStore {
  return new RedisStore({
    sendCommand: (...args: string[]): Promise<RedisReply> =>
      client.call(args[0]!, ...args.slice(1)) as Promise<RedisReply>,
    prefix: "rl:",
  });
}

/** Create rate limiter after Redis is connected (or use in-memory fallback). */
export function createGlobalRateLimiter(redisClient: Redis | null): RateLimitRequestHandler {
  const store = redisClient ? createRedisStore(redisClient) : undefined;

  return rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    store,
    keyGenerator: (req) => {
      const userId = (req.body as { userId?: string })?.userId;
      return userId ?? req.ip ?? "anonymous";
    },
    handler: (req, res) => {
      writeAuditLog({
        traceId: req.traceId ?? "unknown",
        userId: (req.body as { userId?: string })?.userId ?? "anonymous",
        sessionId: (req.body as { sessionId?: string })?.sessionId ?? "unknown",
        eventType: "rate_limited",
        payload: { ip: req.ip },
      });
      res.status(429).json({
        error: "Too many requests",
        code: "RATE_LIMITED",
      });
    },
  });
}
