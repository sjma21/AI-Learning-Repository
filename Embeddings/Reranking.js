import "dotenv/config";
import OpenAI from "openai";
import pkg from "faiss-node";

const { IndexFlatL2 } = pkg;

// -----------------------------------
// OpenAI / OpenRouter Setup
// -----------------------------------
const apiKey = process.env.OPENROUTER_API_KEY;

if (!apiKey) {
  throw new Error("Missing OPENROUTER_API_KEY");
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});

// -----------------------------------
// Sample Document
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

The support team is available 24/7.

Refund requests are usually processed within 3 business days.
`;

// -----------------------------------
// Chunking
// -----------------------------------
function chunkText(text, chunkSize = 40) {
  const words = text.split(" ");

  const chunks = [];

  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize).join(" "));
  }

  return chunks;
}

const chunks = chunkText(documentText);

console.log("\n========== CHUNKS ==========\n");

chunks.forEach((chunk, index) => {
  console.log(`\n--- Chunk ${index + 1} ---\n`);
  console.log(chunk);
});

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
// Retrieve Candidate Chunks
// -----------------------------------
async function retrieve(query, topK = 5) {

    const [queryEmbedding] =
      await embedTexts([query]);
  
    // Prevent k > total chunks
    const safeTopK = Math.min(
      topK,
      chunkStore.length
    );
  
    const result = index.search(
      queryEmbedding,
      safeTopK
    );
  
    const { labels, distances } = result;
  
    return labels.map((idx, i) => ({
      chunk: chunkStore[idx],
      distance: distances[i],
    }));
  }
// -----------------------------------
// Rerank Chunks with LLM
// -----------------------------------
async function rerankChunks(query, chunks) {
  const scoredChunks = [];

  for (const chunk of chunks) {
    const prompt = `
You are a retrieval reranker.

Query:
${query}

Chunk:
${chunk}

Rate how relevant this chunk is for answering the query.

Return ONLY a number from 1 to 10.
`;

    const response = await client.chat.completions.create({
      model: "openai/gpt-4.1-mini",

      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],

      max_tokens: 20,
      temperature: 0,
    });

    const scoreText =
      response.choices[0].message.content.trim();

    const score = Number(scoreText);

    scoredChunks.push({
      chunk,
      score: isNaN(score) ? 0 : score,
    });
  }

  // Higher score = more relevant
  scoredChunks.sort((a, b) => b.score - a.score);

  return scoredChunks;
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

    max_tokens: 200,
    temperature: 0.2,
  });

  return response.choices[0].message.content;
}

// -----------------------------------
// Full RAG Pipeline
// -----------------------------------
async function rag(query) {

  // Step 1 → Build vector index
  await buildIndex(chunks);

  // Step 2 → Retrieve candidates
  const retrievedChunks = await retrieve(query, 5);

  console.log("\n========== RETRIEVED CHUNKS ==========\n");

  retrievedChunks.forEach((item, index) => {
    console.log(`\n--- Candidate ${index + 1} ---`);
    console.log(`Distance: ${item.distance}`);
    console.log(item.chunk);
  });

  // Step 3 → Extract raw chunks
  const rawChunks = retrievedChunks.map(
    item => item.chunk
  );

  // Step 4 → Rerank
  const rerankedChunks = await rerankChunks(
    query,
    rawChunks
  );

  console.log("\n========== RERANKED CHUNKS ==========\n");

  rerankedChunks.forEach((item, index) => {
    console.log(`\n--- Rank ${index + 1} ---`);
    console.log(`Score: ${item.score}`);
    console.log(item.chunk);
  });

  // Step 5 → Keep best chunks
  const bestChunks = rerankedChunks
    .slice(0, 2)
    .map(item => item.chunk);

  // Step 6 → Generate answer
  const answer = await generateAnswer(
    query,
    bestChunks
  );

  return answer;
}

// -----------------------------------
// Run
// -----------------------------------
(async () => {

  const query =
    "What is the Tokamak refund policy?";

  const answer = await rag(query);

  console.log("\n========== FINAL ANSWER ==========\n");

  console.log(answer);

})();