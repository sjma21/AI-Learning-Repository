import "dotenv/config";
import OpenAI from "openai";
import pkg from "faiss-node";

const { IndexFlatL2 } = pkg;

// -----------------------------------
// OpenAI / OpenRouter Setup
// -----------------------------------
const apiKey = process.env.OPENROUTER_API_KEY;

if (!apiKey) {
  throw new Error("Missing API key");
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});

// -----------------------------------
// Sample Long Document
// -----------------------------------
const documentText = `
Tokamak is an AI-powered trading platform.

Tokamak refund policy allows returns within 7 days of purchase.
Users must provide a valid order ID for refunds.

Premium users receive priority customer support.

Machine learning models are used for fraud detection.

The platform supports crypto and stock trading.

Users can enable two-factor authentication for better security.

Enterprise users receive dedicated infrastructure and analytics.
`;

// -----------------------------------
// Chunking
// -----------------------------------
function chunkText(text, chunkSize = 10) {
  const words = text.split(" ");
  const chunks = [];

  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize).join(" "));
  }

  return chunks;
}

// -----------------------------------
// Embeddings
// -----------------------------------
async function embedTexts(texts) {
  const response = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
  });

  return response.data.map((item) => item.embedding);
}

// -----------------------------------
// FAISS Index
// -----------------------------------
let index;
let chunkStore = [];

async function buildIndex(chunks) {
  const embeddings = await embedTexts(chunks);

  const dimension = embeddings[0].length;

  index = new IndexFlatL2(dimension);

  chunkStore = chunks;

  // FAISS expects flat array
  index.add(embeddings.flat());
}

// -----------------------------------
// Retrieve Relevant Chunks
// -----------------------------------
async function retrieve(query, topK = 2) {
  const [queryEmbedding] = await embedTexts([query]);

  const result = index.search(queryEmbedding, topK);

  const { labels } = result;

  return labels.map((idx) => chunkStore[idx]);
}

// -----------------------------------
// Generate Final Answer
// -----------------------------------
async function generateAnswer(query, contextChunks) {
  const context = contextChunks.join("\n\n");

  const prompt = `
Answer the question ONLY from the provided context.

Context:
${context}

Question:
${query}
`;

  const response = await client.chat.completions.create({
    model: "openai/gpt-4.1-mini",
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],

    max_tokens:200
  });

  return response.choices[0].message.content;
}

// -----------------------------------
// Full RAG Pipeline
// -----------------------------------
async function rag(query) {
  const chunks = chunkText(documentText);

  console.log("\nChunks:");
  console.log(chunks);

  await buildIndex(chunks);

  const retrievedChunks = await retrieve(query , );

  console.log("\nRetrieved Chunks:");
  console.log(retrievedChunks);

  const answer = await generateAnswer(query, retrievedChunks);

  return answer;
}

// -----------------------------------
// Run
// -----------------------------------
(async () => {
  const query = "What security features does Tokamak support?";

  const answer = await rag(query);

  console.log("\nFinal Answer:");
  console.log(answer);
})();