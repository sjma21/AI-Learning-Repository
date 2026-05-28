import "dotenv/config";
import OpenAI from "openai";
import pkg from "pg";

const { Client } = pkg;

const apiKey =
  process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY;

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});
const db = new Client({
  connectionString: process.env.DATABASE_URL,
});

await db.connect();

// -----------------------------
// Corpus
// -----------------------------
const documents = [
  "I love playing football",
  "Artificial intelligence is transforming technology",
  "The dog is running in the park",
  "Machine learning enables predictive systems",
  "Cats are very independent animals",
];

// -----------------------------
// Embed
// -----------------------------
async function embedTexts(texts) {
  const response = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
  });

  return response.data.map((item) => item.embedding);
}

// -----------------------------
// Insert into DB
// -----------------------------
async function insertDocuments() {
  const embeddings = await embedTexts(documents);

  for (let i = 0; i < documents.length; i++) {
    await db.query(
      "INSERT INTO documents (content, embedding) VALUES ($1, $2)",
      [documents[i], `[${embeddings[i].join(",")}]`]
    );
  }

  console.log("Inserted documents");
}

await insertDocuments();
await db.end();