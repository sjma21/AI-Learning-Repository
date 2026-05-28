import "dotenv/config";
import { CohereClient } from "cohere-ai";

const apiKey = process.env.COHERE_API_KEY;

if (!apiKey) {
  throw new Error("Missing Cohere API key");
}

const cohere = new CohereClient({ token: apiKey });

// -----------------------------
// Sample Corpus
// -----------------------------
const documents = [
  "I love playing football",
  "Artificial intelligence is transforming technology",
  "The dog is running in the park",
  "Machine learning enables predictive systems",
  "Cats are very independent animals",
];

// -----------------------------
// Embed documents
// -----------------------------
async function embedDocuments(texts) {
  const response = await cohere.embed({
    model: "embed-english-v3.0",
    texts,
    inputType: "search_document",
    embeddingTypes: ["float"],
  });

  return response.embeddings.float;
}

// -----------------------------
// Embed query
// -----------------------------
async function embedQuery(query) {
  const response = await cohere.embed({
    model: "embed-english-v3.0",
    texts: [query],
    inputType: "search_query",
    embeddingTypes: ["float"],
  });

  return response.embeddings.float[0];
}

// -----------------------------
// Cosine similarity
// -----------------------------
function cosineSimilarity(vecA, vecB) {
  let dot = 0.0;
  let normA = 0.0;
  let normB = 0.0;

  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// -----------------------------
// Build index
// -----------------------------
let index = [];

async function buildIndex() {
  const embeddings = await embedDocuments(documents);

  index = documents.map((doc, i) => ({
    text: doc,
    embedding: embeddings[i],
  }));
}

// -----------------------------
// Search
// -----------------------------
export async function search(query, topK = 3) {
  const queryEmbedding = await embedQuery(query);

  const results = index.map((item) => {
    const score = cosineSimilarity(queryEmbedding, item.embedding);
    return {
      text: item.text,
      score,
    };
  });

  results.sort((a, b) => b.score - a.score);

  return results.slice(0, topK);
}

// -----------------------------
// Run demo
// -----------------------------
(async () => {
  await buildIndex();

  const query = "How AI is changing the world";

  const results = await search(query);

  console.log("Query:", query);
  console.log("Results:");
  console.log(results);
})();