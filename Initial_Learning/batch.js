import "dotenv/config";
import OpenAI from "openai";

const apiKey =
  process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY;

if (!apiKey) {
  throw new Error("Missing API key");
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});

async function callWithRetry(fn, retries = 5, delay = 1000) {
  try {
    return await fn();
  } catch (err) {
    if ((err.status === 429 || err.status >= 500) && retries > 0) {
      const jitter = Math.random() * 300;
      const waitTime = Math.min(delay + jitter, 30000);

      console.log(`Retrying in ${Math.round(waitTime)} ms...`);

      await new Promise((res) => setTimeout(res, waitTime));

      return callWithRetry(fn, retries - 1, delay * 2);
    }
    throw err;
  }
}


async function processBatch(inputs) {
  const prompt = `
You are a precise assistant.

Answer ALL queries and return STRICT JSON.

Input:
${JSON.stringify(inputs, null, 2)}

Output format:
[
  { "id": number, "answer": string }
]

Rules:
- Do not add extra fields
- Do not add explanation
- Return only JSON
`;

  const response = await callWithRetry(() =>
    client.chat.completions.create({
      model: "openai/gpt-oss-120b:free",
      temperature: 0.3,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    })
  );

  const text = response.choices[0]?.message?.content ?? "";

  return safeParseJSON(text);
}


function safeParseJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    console.warn("Invalid JSON. Raw output:\n", text);
    return null;
  }
}


async function main() {
  const inputs = [
    { id: 1, question: "List one city in France that is not Paris" },
    { id: 2, question: "List one city in Germany" },
    { id: 3, question: "List one city in India" },
  ];

  const result = await processBatch(inputs);

  console.log("Final Output:");
  console.log(result);
}

main();