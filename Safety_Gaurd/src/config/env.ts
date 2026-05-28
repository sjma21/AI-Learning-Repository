import { config } from "dotenv";
import { z } from "zod";

config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),

  ANTHROPIC_API_KEY: z.string().min(1, "ANTHROPIC_API_KEY is required"),
  ANTHROPIC_BASE_URL: z.string().url().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-sonnet-4-20250514"),
  /** Faster/cheaper model for moderation classification calls */
  ANTHROPIC_MODERATION_MODEL: z.string().default("claude-haiku-4-5-20251001"),

  REDIS_URL: z.string().default("redis://localhost:6379"),
  REDIS_ENABLED: z
    .string()
    .transform((v) => v === "true")
    .default("true"),

  SAFETY_LEVEL: z.enum(["strict", "balanced", "permissive"]).default("strict"),
  MAX_INPUT_CHARS: z.coerce.number().default(8000),
  MAX_OUTPUT_TOKENS: z.coerce.number().default(1024),
  CONFIDENCE_THRESHOLD: z.coerce.number().min(0).max(1).default(0.7),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().default(30),

  ALLOWED_TOPICS: z.string().default("customer support,billing,product usage"),

  DAILY_TOKEN_BUDGET_PER_USER: z.coerce.number().default(50_000),

  LANGFUSE_ENABLED: z
    .string()
    .transform((v) => v === "true")
    .default("false"),
  LANGFUSE_PUBLIC_KEY: z.string().optional(),
  LANGFUSE_SECRET_KEY: z.string().optional(),
  LANGFUSE_HOST: z.string().url().optional(),

  CORS_ORIGIN: z.string().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
    process.exit(1);
  }
  return parsed.data;
}

export const env = loadEnv();

export function getAllowedTopics(): string[] {
  return env.ALLOWED_TOPICS.split(",").map((t) => t.trim().toLowerCase());
}
