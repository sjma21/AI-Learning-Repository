import OpenAI from "openai";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import cosineSimilarity from "cosine-similarity";

dotenv.config();

const llm = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

// In-memory vector store — holds both image and text entries
const vectorStore = [];

// ------------------------------------------------
// Jina CLIP v2 — shared embedding space for text + images
// ------------------------------------------------
async function generateEmbeddings(inputs) {
  const response = await fetch("https://api.jina.ai/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.JINA_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: "jina-clip-v2", input: inputs }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Jina API ${response.status}: ${text}`);
  }

  const data = await response.json();
  return data.data.map((d) => d.embedding);
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif" }[ext] ?? "image/png";
}

// ------------------------------------------------
// Index an image (optionally with a text description)
// When both are provided, their embeddings are averaged
// so the entry is anchored in both visual + text space.
// ------------------------------------------------
async function indexImage(filePath, description = "") {
  console.log(`Indexing image: ${filePath}`);

  const base64 = fs.readFileSync(filePath).toString("base64");
  const dataUrl = `data:${getMimeType(filePath)};base64,${base64}`;

  const inputs = [{ image: dataUrl }];
  if (description) inputs.push({ text: description });

  const embeddings = await generateEmbeddings(inputs);

  // Average visual + text embeddings when description is present
  const embedding =
    embeddings.length === 1
      ? embeddings[0]
      : embeddings[0].map((v, i) => (v + embeddings[1][i]) / 2);

  vectorStore.push({ type: "image", filePath, description, embedding });
  console.log(`  ✓ indexed`);
}

// ------------------------------------------------
// Index a plain text document
// ------------------------------------------------
async function indexText(text, metadata = {}) {
  console.log(`Indexing text: "${text.slice(0, 60)}"`);

  const [embedding] = await generateEmbeddings([{ text }]);
  vectorStore.push({ type: "text", text, metadata, embedding });
  console.log(`  ✓ indexed`);
}

// ------------------------------------------------
// Search across all modalities with a text query
// ------------------------------------------------
async function search(query, topK = 3) {
  console.log(`\nSearching: "${query}"`);

  const [queryEmbedding] = await generateEmbeddings([{ text: query }]);

  return vectorStore
    .map((item) => ({
      ...item,
      similarity: cosineSimilarity(queryEmbedding, item.embedding),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);
}

// ------------------------------------------------
// Generate answer using retrieved context (OpenRouter vision LLM)
// Images are sent as base64 so the model actually sees them
// ------------------------------------------------
async function generateAnswer(query, results) {
  // Build multimodal content array for the user message
  const userContent = [
    { type: "text", text: `Question: ${query}\n\nHere are the retrieved results:` },
  ];

  results.forEach((r, i) => {
    if (r.type === "image") {
      const base64 = fs.readFileSync(r.filePath).toString("base64");
      const mimeType = getMimeType(r.filePath);
      userContent.push(
        { type: "text", text: `[${i + 1}] Image (${r.description}, similarity: ${r.similarity.toFixed(4)}):` },
        { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } }
      );
    } else {
      userContent.push({
        type: "text",
        text: `[${i + 1}] Text (similarity: ${r.similarity.toFixed(4)}): ${r.text}`,
      });
    }
  });

  const response = await llm.chat.completions.create({
    model: "google/gemma-4-31b-it:free",
    max_tokens: 1024,
    messages: [
      {
        role: "system",
        content: "You are a helpful assistant. Answer the user's question based on the retrieved images and text provided. Describe what you see in the images where relevant.",
      },
      {
        role: "user",
        content: userContent,
      },
    ],
  });

  return response.choices[0].message.content;
}

// ------------------------------------------------
// Main
// ------------------------------------------------
async function main() {
  // Index images with descriptions
  await indexImage("./images/redis.png", "Redis cache architecture diagram");
  await indexImage("./images/kubernetes.png", "Kubernetes deployment dashboard");
  await indexImage("./images/react-ui.png", "React admin dashboard UI");

  // Index text documents into the same vector store
  await indexText("Redis is an in-memory data store used for caching and pub/sub messaging");
  await indexText("Kubernetes orchestrates containerized workloads across a cluster of nodes");
  await indexText("React is a JavaScript library for building component-based user interfaces");

  // Text query → surfaces both images and text across modalities
  const query = "infrastructure and caching systems";
  const results = await search(query);

  console.log("\n=== RETRIEVED CONTEXT ===\n");
  for (const r of results) {
    if (r.type === "image") {
      console.log({ type: "image", file: r.filePath, description: r.description, similarity: r.similarity.toFixed(4) });
    } else {
      console.log({ type: "text", text: r.text, similarity: r.similarity.toFixed(4) });
    }
  }

  const answer = await generateAnswer(query, results);
  console.log("\n=== LLM ANSWER ===\n");
  console.log(answer);
}

main();
