import "dotenv/config";
import OpenAI from "openai";
import pkg from "faiss-node";

const { IndexFlatL2 } = pkg;

// -----------------------------
// Setup OpenAI (via OpenRouter)
// -----------------------------
const apiKey = process.env.OPENROUTER_API_KEY;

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
// Tokenizer (simple)
// -----------------------------
function tokenize(text) {
  return text.toLowerCase().split(/\W+/).filter(Boolean);
}

// -----------------------------
// Keyword score (simple overlap)
// -----------------------------
function keywordScore(query, doc) {
  const qTokens = tokenize(query);
  const dTokens = tokenize(doc);

  let match = 0;

  for (const token of qTokens) {
    if (dTokens.includes(token)) {
      match++;
    }
  }

  return qTokens.length ? match / qTokens.length : 0;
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

  docStore = documents;

  // faiss-node expects flat array
  index.add(embeddings.flat());
}

// -----------------------------
// Hybrid Search
// -----------------------------
async function search(query, topK = 3) {
  const [queryEmbedding] = await embedTexts([query]);

  // IMPORTANT: get all results for hybrid scoring
  const result = index.search(queryEmbedding, documents.length);

  const { labels, distances } = result;

  const results = labels.map((idx, i) => {
    const doc = docStore[idx];

    // Convert L2 distance → similarity (higher is better)
    const semanticScore = 1 / (1 + distances[i]);

    const keyword = keywordScore(query, doc);

    // Combine scores (tunable weights)
    const finalScore = 0.7 * semanticScore + 0.3 * keyword;

    return {
      text: doc,
      semantic: semanticScore,
      keyword,
      score: finalScore,
    };
  });

  // Sort by hybrid score
  results.sort((a, b) => b.score - a.score);

  return results.slice(0, topK);
}

// -----------------------------
// Run
// -----------------------------
(async () => {
  await buildIndex();

  const queries = [
    "How AI is changing the world",
    "football",
    "AI football",
  ];

  for (const query of queries) {
    const results = await search(query);

    console.log("\nQuery:", query);
    console.log("Results:");
    console.log(results);
  }
})();