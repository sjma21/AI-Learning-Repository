import "dotenv/config";
import OpenAI from "openai";
import pkg from "faiss-node";
const { IndexFlatL2 } = pkg;


const apiKey = process.env.OPENROUTER_API_KEY 


if (!apiKey) {
    throw new Error("Missing API key");
  }
  
const client = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey,
});
  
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
// Embeddings
// -----------------------------
async function embedTexts(texts) {
  const response = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
  });

  return response.data.map((item) => item.embedding);
}

// -----------------------------
// FAISS index
// -----------------------------
let index;
let docStore = [];

async function buildIndex() {
  const embeddings = await embedTexts(documents);

  const dimension = embeddings[0].length;

  index = new IndexFlatL2(dimension);

  // store mapping
  docStore = documents;

  // add vectors (faiss-node requires a flat 1D array)
  index.add(embeddings.flat());
}

// -----------------------------
// Search
// -----------------------------
async function search(query, topK = 3) {
  const [queryEmbedding] = await embedTexts([query]);

  const result = index.search(queryEmbedding, topK);

  const { labels, distances } = result;

  return labels.map((idx, i) => ({
    text: docStore[idx],
    score: distances[i],
  }));
}

// -----------------------------
// Run
// -----------------------------
(async () => {
  await buildIndex();

  const query = "How AI is changing the world";

  const results = await search(query);

  console.log(results);
})();