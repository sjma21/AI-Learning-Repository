import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

export async function chat(messages) {
  const response = await client.chat.completions.create({
    model: "openai/gpt-4.1-mini",
    messages,
    max_tokens : 1024
  });

  return response.choices[0].message.content;
}

export async function createEmbedding(text) {
  const response = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  return response.data[0].embedding;
}


export async function extractSemanticMemory(
    text
  ) {
    const response =
      await client.chat.completions.create({
        model: "openai/gpt-4.1-mini",
        max_tokens: 1024,

        response_format: {
          type: "json_object",
        },
  
        messages: [
          {
            role: "system",
            content: `
  Extract stable long-term user facts.
  
  Return JSON:
  
  {
    "store": boolean,
    "key": string,
    "value": string
  }
  
  Only store meaningful long-term facts.
  Examples:
  - preferred_language
  - preferred_database
  - role
  - experience_level
  
  Do NOT store:
  - greetings
  - thanks
  - temporary statements
            `,
          },
  
          {
            role: "user",
            content: text,
          },
        ],
      });
  
    return JSON.parse(
      response.choices[0].message.content
    );
  }

  export async function summarizeConversation(
    messages
  ) {
    const formatted = messages
      .map(
        (m) =>
          `${m.role}: ${m.content}`
      )
      .join("\n");
  
    const response =
      await client.chat.completions.create({
        model: "openai/gpt-4.1-mini",
        max_tokens: 1024,

        messages: [
          {
            role: "system",
            content: `
  Summarize the conversation.
  
  Preserve:
  - important decisions
  - preferences
  - goals
  - constraints
  - technical discussions
  
  Discard:
  - greetings
  - filler
  - acknowledgements
  - repetition
  
  Return concise but information-rich summary.
            `,
          },
  
          {
            role: "user",
            content: formatted,
          },
        ],
      });
  
    return response.choices[0].message.content;
  }