import "dotenv/config";
import OpenAI from "openai";

const apiKey =
  process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY;

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});

const text = `
React is a JavaScript library used for building user interfaces.
It uses components and a virtual DOM to improve performance.
It is maintained by Meta.
`;

const response = await client.chat.completions.create({
    model: "openai/gpt-oss-120b:free",
    temperature: 0.5,
    messages: [
      {
        role: "system",
        // content: `Summarize this text:\n${text}`,
        // content : `Summarize the following text in bullet points:\n${text}`,
        content: `
Summarize the following text using EXACTLY this format:

- Topic:
- Key Points:
- Technology:
- Organization:

Text:
${text}

Rules:
- Do not add extra fields
- Keep answers concise
- Follow the format strictly
`,
      },
    ],
  });
  
  console.log(response.choices[0]?.message?.content ?? "");