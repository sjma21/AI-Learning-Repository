import { getRedis } from "../config/redis.js";
import { env } from "../config/env.js";
import { GuardrailError } from "./errors.js";

const memoryUsage = new Map<string, number>();

function todayKey(userId: string): string {
  const date = new Date().toISOString().slice(0, 10);
  return `tokens:${userId}:${date}`;
}

export async function trackTokenUsage(userId: string, tokens: number): Promise<void> {
  const key = todayKey(userId);
  const redis = getRedis();

  if (redis) {
    await redis.incrby(key, tokens);
    await redis.expire(key, 86_400);
    return;
  }

  memoryUsage.set(key, (memoryUsage.get(key) ?? 0) + tokens);
}

export async function checkTokenBudget(userId: string): Promise<void> {
  const key = todayKey(userId);
  const redis = getRedis();
  let used = 0;

  if (redis) {
    const val = await redis.get(key);
    used = val ? parseInt(val, 10) : 0;
  } else {
    used = memoryUsage.get(key) ?? 0;
  }

  if (used >= env.DAILY_TOKEN_BUDGET_PER_USER) {
    throw new GuardrailError(
      "Daily token budget exceeded",
      "TOKEN_BUDGET_EXCEEDED",
      429
    );
  }
}

export async function getTokenUsage(userId: string): Promise<number> {
  const key = todayKey(userId);
  const redis = getRedis();
  if (redis) {
    const val = await redis.get(key);
    return val ? parseInt(val, 10) : 0;
  }
  return memoryUsage.get(key) ?? 0;
}
