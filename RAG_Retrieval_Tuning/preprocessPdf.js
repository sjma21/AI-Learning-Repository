import "dotenv/config";
import OpenAI from "openai";
import { PDFParse } from "pdf-parse";
import { resolve } from "path";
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
// Read PDF
// -----------------------------------
const parser = new PDFParse({
  url: resolve("sample.pdf"),
});

// -----------------------------------
// Extract text
// -----------------------------------
const data = await parser.getText();

const rawText = data.text;

// -----------------------------------
// Clean text
// -----------------------------------
function cleanText(text) {
  return text
    .replace(/\r\n/g, "\n")       // normalize line endings
    .replace(/\n+/g, "\n")        // remove excessive newlines
    .replace(/\s+/g, " ")         // collapse spaces
    .replace(/Page \d+/gi, "")    // remove page numbers
    .replace(/  +/g, " ")         // remove extra spaces
    .trim();
}

const cleanedText = cleanText(rawText);

console.log("\n========== CLEANED TEXT ==========\n");
console.log(cleanedText);

// -----------------------------------
// Chunking
// -----------------------------------
function chunkText(text, chunkSize = 100) {
  const words = text.split(" ");

  const chunks = [];

  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize).join(" "));
  }

  return chunks;
}

const chunks = chunkText(cleanedText);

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

  // faiss-node expects flat array
  index.add(embeddings.flat());
}

// -----------------------------------
// Retrieve Relevant Chunks
// -----------------------------------
async function retrieve(query, topK = 2) {
  const [queryEmbedding] = await embedTexts([query]);

  const result = index.search(queryEmbedding, topK);

  const { labels, distances } = result;

  return labels.map((idx, i) => ({
    chunk: chunkStore[idx],
    distance: distances[i],
  }));
}

// -----------------------------------
// Generate Answer
// -----------------------------------
async function generateAnswer(query, retrievedChunks) {
  const context = retrievedChunks
    .map((item) => item.chunk)
    .join("\n\n");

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
  // Build vector index
  await buildIndex(chunks);

  // Retrieve relevant chunks
  const retrievedChunks = await retrieve(query, 2);

  console.log("\n========== RETRIEVED CHUNKS ==========\n");

  retrievedChunks.forEach((item, index) => {
    console.log(`\n--- Retrieved Chunk ${index + 1} ---`);
    console.log(`Distance: ${item.distance}`);
    console.log(item.chunk);
  });

  // Generate final answer
  const answer = await generateAnswer(query, retrievedChunks);

  return answer;
}

// -----------------------------------
// Run
// -----------------------------------
(async () => {
  const query = "What is this PDF about?";

  const answer = await rag(query);

  console.log("\n========== FINAL ANSWER ==========\n");
  console.log(answer);
})();