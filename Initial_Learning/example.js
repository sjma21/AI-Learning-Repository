import "dotenv/config";
import OpenAI from "openai";

const apiKey =
  process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY;

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});

const response = await client.chat.completions.create({
  model: "openai/gpt-oss-120b:free",
  temperature : 1,
  messages: [
    {
      role: "user",
      content: "List one city in France that is not Paris",
    },
  ],
});
console.log("Hii there");
console.log(response.choices[0]?.message?.content ?? "");
