import OpenAI from "openai";
import { encoding_for_model } from "tiktoken";

const apiKey =
  process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY;

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});

const enc = encoding_for_model("gpt-4");

const content = "Explain how to boil an egg in 3 simple steps.";

// Count tokens BEFORE sending
const inputTokens = enc.encode(content).length;
console.log("Input tokens:", inputTokens);

const response = await client.chat.completions.create({
  model: "openai/gpt-oss-120b:free",
  messages: [
    {
      role: "user",
      content,
    },
  ],
});

// Count output tokens
const outputText = response.choices[0]?.message?.content ?? "";
const outputTokens = enc.encode(outputText).length;

console.log("Output tokens:", outputTokens);

enc.free();

console.log(outputText);