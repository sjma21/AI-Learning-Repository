/**
 * Application entry point.
 *
 * Architecture:
 * - server.js bootstraps Express and wires middleware + routes
 * - src/routes/     HTTP layer (validation, SSE headers)
 * - src/services/   business logic (streaming orchestration)
 * - src/llm/        LangChain + OpenRouter client
 * - src/utils/      SSE helpers, structured logging
 * - src/middleware/ cross-cutting concerns
 *
 * LangSmith: set LANGCHAIN_TRACING_V2=true before any LangChain import.
 * dotenv is loaded first so tracing env vars are available at import time.
 */
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import { fileURLToPath } from "url";

import { requestLogger } from "./src/middleware/requestLogger.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import streamRoutes from "./src/routes/stream.routes.js";
import { logger } from "./src/utils/logger.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);
app.use(express.static(path.join(__dirname, "public")));

app.use(streamRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  logger.info("server.started", {
    port: PORT,
    model: process.env.OPENROUTER_MODEL || "(default)",
    langsmithTracing: process.env.LANGCHAIN_TRACING_V2 === "true",
    langsmithProject: process.env.LANGCHAIN_PROJECT || "(default)",
  });
});
