import { z } from "zod";

export const weatherArgsSchema = z.object({
  city: z.string().min(1).max(100),
  units: z.enum(["celsius", "fahrenheit"]).optional().default("celsius"),
});

export const searchArgsSchema = z.object({
  query: z.string().min(1).max(200),
  limit: z.number().int().min(1).max(10).optional().default(5),
});

export const calculatorArgsSchema = z.object({
  expression: z
    .string()
    .max(100)
    .regex(/^[0-9+\-*/().\s]+$/, "Only safe math characters allowed"),
});

export const sendEmailArgsSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1).max(200),
  body: z.string().min(1).max(5000),
});

export const deleteDataArgsSchema = z.object({
  resourceId: z.string().uuid(),
  resourceType: z.enum(["document", "record", "session"]),
});

export type ToolName =
  | "weather"
  | "search"
  | "calculator"
  | "send_email"
  | "delete_data";

export const TOOL_SCHEMAS: Record<ToolName, z.ZodType<unknown>> = {
  weather: weatherArgsSchema,
  search: searchArgsSchema,
  calculator: calculatorArgsSchema,
  send_email: sendEmailArgsSchema,
  delete_data: deleteDataArgsSchema,
};

export const TOOL_RISK_LEVELS: Record<ToolName, "low" | "medium" | "high"> = {
  weather: "low",
  search: "low",
  calculator: "low",
  send_email: "high",
  delete_data: "high",
};

export const TOOL_REQUIRES_APPROVAL: Record<ToolName, boolean> = {
  weather: false,
  search: false,
  calculator: false,
  send_email: true,
  delete_data: true,
};

export const ALLOWED_TOOLS: ToolName[] = [
  "weather",
  "search",
  "calculator",
  "send_email",
  "delete_data",
];
