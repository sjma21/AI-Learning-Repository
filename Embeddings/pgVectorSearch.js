import "dotenv/config";
import OpenAI from "openai";
import pkg from "pg";

const { Client } = pkg;

const apiKey =
  process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY;

if (!apiKey) {
  throw new Error("Missing API key");
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});

const db = new Client({
  connectionString: process.env.DATABASE_URL,
});

await db.connect();

// -----------------------------
// Embed query
// -----------------------------
async function embedQuery(query) {
  const res = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: [query],
  });

  return res.data[0].embedding;
}

// -----------------------------
// Search
// -----------------------------
async function search(query, topK = 3) {
  const embedding = await embedQuery(query);

  const result = await db.query(
    `
    SELECT content,
           embedding <-> $1 AS distance
    FROM documents
    ORDER BY embedding <-> $1
    LIMIT $2
    `,
    [`[${embedding.join(",")}]`, topK]
  );

  return result.rows;
}

// -----------------------------
// Run
// -----------------------------
const query = "How AI is changing the world";

const results = await search(query);

console.log("Query:", query);
console.log("Results:", results);

await db.end();