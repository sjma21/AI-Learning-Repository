/**
 * OpenRouter LLM client via LangChain's ChatOpenAI-compatible interface.
 *
 * OpenRouter exposes an OpenAI-compatible API, so ChatOpenAI works with a custom baseURL.
 *
 * LangSmith tracing (automatic when env vars are set):
 * - LANGCHAIN_TRACING_V2=true  → enables the LangSmith tracer
 * - LANGCHAIN_API_KEY          → authenticates to smith.langchain.com
 * - LANGCHAIN_PROJECT          → groups traces under a project name in the dashboard
 *
 * What LangSmith traces:
 * - Each LLM invocation becomes a RUN with inputs (messages) and outputs (completion)
 * - Nested operations form a tree: chain → model → (optional) tools
 * - Spans: child runs inside a parent trace (e.g. one stream chunk batch vs full chain)
 * - In the dashboard you see: latency, token usage, errors, and full message payloads
 *
 * Request chains appear as a tree: your stream handler → ChatOpenAI.stream → OpenRouter HTTP.
 */
import { ChatOpenAI } from "@langchain/openai";
import { logger } from "../utils/logger.js";

let _model = null;

/**
 * Singleton ChatOpenAI instance configured for OpenRouter.
 */
export function getChatModel() {
  if (_model) return _model;

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }

  const modelName =
    process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";
  const temperature = Number(process.env.OPENROUTER_TEMPERATURE ?? 0.7);

  _model = new ChatOpenAI({
    apiKey,
    model: modelName,
    temperature,
    streaming: true,
    configuration: {
      baseURL: "https://openrouter.ai/api/v1",
    },
  });

  logger.info("llm.client.initialized", {
    model: modelName,
    temperature,
    provider: "openrouter",
  });

  return _model;
}
