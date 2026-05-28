import type { ToolName } from "./schemas.js";
import {
  weatherArgsSchema,
  searchArgsSchema,
  calculatorArgsSchema,
  sendEmailArgsSchema,
  deleteDataArgsSchema,
} from "./schemas.js";

/** Sandboxed tool implementations — no arbitrary code execution */
export async function executeToolImplementation(
  name: ToolName,
  args: unknown
): Promise<unknown> {
  switch (name) {
    case "weather": {
      const { city, units } = weatherArgsSchema.parse(args);
      return {
        city,
        temperature: units === "fahrenheit" ? 72 : 22,
        conditions: "Partly cloudy",
        source: "mock_weather_api",
      };
    }
    case "search": {
      const { query, limit } = searchArgsSchema.parse(args);
      return {
        results: Array.from({ length: Math.min(limit, 3) }, (_, i) => ({
          title: `Result ${i + 1} for "${query}"`,
          snippet: "Mock search result from sandboxed index.",
        })),
      };
    }
    case "calculator": {
      const { expression } = calculatorArgsSchema.parse(args);
      // Safe eval via Function — only after regex validation
      const result = Function(`"use strict"; return (${expression})`)() as number;
      if (typeof result !== "number" || !Number.isFinite(result)) {
        throw new Error("Invalid calculation result");
      }
      return { expression, result };
    }
    case "send_email": {
      const parsed = sendEmailArgsSchema.parse(args);
      return { status: "queued", messageId: `mock-${Date.now()}`, ...parsed };
    }
    case "delete_data": {
      const parsed = deleteDataArgsSchema.parse(args);
      return { status: "pending_deletion", ...parsed };
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
