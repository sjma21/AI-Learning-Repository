import "dotenv/config";
import OpenAI from "openai";

const apiKey =
  process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY;

if (!apiKey) {
  console.error(
    "Missing API key: add OPENROUTER_API_KEY (or OPENAI_API_KEY) to .env, for example:\n" +
      "  npm run q1\n" +
      "  node q1.js"
  );
  process.exit(1);
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});

// Retry wrapper
async function callWithRetry(fn, retries = 5, delay = 1000) {
  try {
    return await fn();
  } catch (err) {
    if (err.status === 429 && retries > 0) {
      const jitter = Math.random() * 300;
      const waitTime = Math.min(delay + jitter, 30000); 

      console.log(`429 hit. Retrying in ${Math.round(waitTime)} ms...`);

      await new Promise((res) => setTimeout(res, waitTime));

      return callWithRetry(fn, retries - 1, delay * 2);
    }
    throw err;
  }
}

// Wrap your existing call
const response = await callWithRetry(() =>
  client.chat.completions.create({
    model: "openai/gpt-oss-120b:free",
    temperature: 1,
    messages: [
      {
        role: "user",
        content: "List one city in France that is not Paris",
      },
    ],
  })
);

// console.log(response.choices[0]?.message?.content ?? "");

console.log(response.choices[0])