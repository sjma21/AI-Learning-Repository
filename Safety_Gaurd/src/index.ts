import express from "express";
import helmet from "helmet";
import cors from "cors";
import pinoHttp from "pino-http";
import { env } from "./config/env.js";
import { connectRedis, disconnectRedis, getRedis } from "./config/redis.js";
import { logger } from "./logging/logger.js";
import { apiRouter } from "./api/routes.js";
import { requestTracing } from "./middleware/requestContext.js";
import { createGlobalRateLimiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Trace-Id"],
  })
);
app.use(
  express.json({
    limit: "100kb",
  })
);
app.use(pinoHttp({ logger }));
app.use(requestTracing);

async function bootstrap(): Promise<void> {
  await connectRedis();
  app.use(createGlobalRateLimiter(getRedis()));

  app.use("/api", apiRouter);
  app.use(errorHandler);

  const server = app.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        env: env.NODE_ENV,
        safetyLevel: env.SAFETY_LEVEL,
        redis: getRedis() ? "connected" : "in-memory fallback",
      },
      "Safety Guard AI backend started"
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down");
    server.close();
    await disconnectRedis();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

bootstrap().catch((err) => {
  logger.fatal({ err }, "Failed to start server");
  process.exit(1);
});
