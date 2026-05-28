import { ChatOpenAI }
  from "@langchain/openai";

const llm = new ChatOpenAI({
  apiKey:
    process.env.OPENROUTER_API_KEY,

  model:
    process.env.OPENROUTER_MODEL,

  configuration: {
    baseURL:
      process.env.OPENROUTER_BASE_URL,
  },

  temperature: 0.7,
  maxTokens: 1024,
});

export default llm;