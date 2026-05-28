import { OpenAIEmbeddings }
  from "@langchain/openai";

const embeddings =
  new OpenAIEmbeddings({
    apiKey:
      process.env.OPENROUTER_API_KEY,

    configuration: {
      baseURL:
        process.env.OPENROUTER_BASE_URL,
    },

    model:
      "text-embedding-3-small",
  });

export async function generateEmbedding(
  text
) {

  return embeddings.embedQuery(text);
}