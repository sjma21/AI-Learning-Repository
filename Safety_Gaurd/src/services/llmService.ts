import type Anthropic from "@anthropic-ai/sdk";
import { env } from "../config/env.js";
import { anthropic } from "../config/anthropic.js";
import type { LlmMessage, TokenUsage } from "../types/index.js";
import { withRetry } from "../utils/retry.js";
import { CircuitBreaker } from "../utils/circuitBreaker.js";

const llmBreaker = new CircuitBreaker(5, 60_000);

const TOOL_DEFINITIONS: Anthropic.Messages.Tool[] = [
  {
    name: "weather",
    description: "Get weather for a city",
    input_schema: {
      type: "object",
      properties: {
        city: { type: "string", description: "City name" },
        units: { type: "string", enum: ["celsius", "fahrenheit"] },
      },
      required: ["city"],
    },
  },
  {
    name: "search",
    description: "Search knowledge base",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "number" },
      },
      required: ["query"],
    },
  },
  {
    name: "calculator",
    description: "Evaluate a safe math expression (digits and +-*/ only)",
    input_schema: {
      type: "object",
      properties: {
        expression: { type: "string" },
      },
      required: ["expression"],
    },
  },
];

export interface LlmCallResult {
  content: string;
  toolCalls: Array<{ name: string; arguments: Record<string, unknown> }>;
  usage: TokenUsage;
}

function toAnthropicMessages(
  messages: LlmMessage[]
): { system: string; conversation: Anthropic.Messages.MessageParam[] } {
  const systemParts = messages.filter((m) => m.role === "system").map((m) => m.content);
  const system = systemParts.join("\n\n");

  const conversation: Anthropic.Messages.MessageParam[] = [];
  for (const m of messages) {
    if (m.role === "system") continue;
    if (m.role === "user" || m.role === "assistant") {
      conversation.push({ role: m.role, content: m.content });
    }
  }

  return { system, conversation };
}

export async function callLlm(messages: LlmMessage[]): Promise<LlmCallResult> {
  const { system, conversation } = toAnthropicMessages(messages);

  const response = await llmBreaker.execute(() =>
    withRetry(async () =>
      anthropic.messages.create({
        model: env.ANTHROPIC_MODEL,
        max_tokens: env.MAX_OUTPUT_TOKENS,
        system:
          system +
          "\n\nYou MUST respond with valid JSON only (no markdown fences) matching the schema in the system rules.",
        messages: conversation,
        tools: TOOL_DEFINITIONS,
        temperature: 0.2,
      })
    )
  );

  const toolCalls: LlmCallResult["toolCalls"] = [];
  let content = "";

  for (const block of response.content) {
    if (block.type === "text") {
      content += block.text;
    } else if (block.type === "tool_use") {
      toolCalls.push({
        name: block.name,
        arguments: block.input as Record<string, unknown>,
      });
    }
  }

  return {
    content: content.trim() || "{}",
    toolCalls,
    usage: {
      promptTokens: response.usage.input_tokens,
      completionTokens: response.usage.output_tokens,
      totalTokens: response.usage.input_tokens + response.usage.output_tokens,
    },
  };
}
