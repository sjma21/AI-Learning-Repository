import "dotenv/config";
import OpenAI from "openai";
import pkg from "faiss-node";

const { IndexFlatL2 } = pkg;

const apiKey = process.env.OPENROUTER_API_KEY;

if (!apiKey) {
  throw new Error("Missing OPENROUTER_API_KEY");
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});



const documents = [
    `
    Tokamak refund policy allows returns
    within 7 days of purchase.
  
    Users must provide a valid order ID
    for refunds.
    `,
  
    `
    Premium users receive priority support.
  
    Enterprise users receive dedicated
    infrastructure and analytics.
    `,
  
    `
    Tokamak supports crypto and stock trading.
  
    Two-factor authentication is available
    for enhanced security.
    `,
  
    `
    Refund requests are processed within
    3 business days.
    `,
  ];

  function chunkText(text, chunkSize = 40) {
    const words = text.split(" ");
  
    const chunks = [];
  
    for (let i = 0; i < words.length; i += chunkSize) {
      chunks.push(
        words.slice(i, i + chunkSize).join(" ")
      );
    }
  
    return chunks;
  }


  const chunks = documents.flatMap(doc =>
    chunkText(doc)
  );
  
  console.log("\n========== CHUNKS ==========\n");
  
  console.log(chunks);

  
  async function embedTexts(texts) {

    const response =
      await client.embeddings.create({
        model: "text-embedding-3-small",
        input: texts,
      });
  
    return response.data.map(
      item => item.embedding
    );
  }


  let index;

  async function buildIndex() {
  
    const embeddings =
      await embedTexts(chunks);
  
    const dimension =
      embeddings[0].length;
  
    index = new IndexFlatL2(dimension);
  
    index.add(embeddings.flat());
  }


  async function retrieve(query, topK = 2) {

    const [queryEmbedding] =
      await embedTexts([query]);
  
    const safeTopK =
      Math.min(topK, chunks.length);
  
    const result =
      index.search(queryEmbedding, safeTopK);
  
    const { labels, distances } = result;
  
    return labels.map((idx, i) => ({
      text: chunks[idx],
      distance: distances[i],
    }));
  }



  async function shouldRetrieve(query) {

    const prompt = `
  You are a retrieval decision agent.
  
  Determine whether this query requires
  external knowledge retrieval from a
  company knowledge base.
  
  Answer ONLY:
  YES
  or
  NO
  
  Query:
  ${query}
  `;
  
    const response =
      await client.chat.completions.create({
  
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
  
    const decision =
      response.choices[0]
        .message.content
        .trim()
        .toUpperCase();
  
    return decision.includes("YES");
  }



  async function directAnswer(query) {

    const response =
      await client.chat.completions.create({
  
        model: "openai/gpt-4.1-mini",
  
        messages: [
          {
            role: "user",
            content: query,
          },
        ],
  
        max_tokens: 200,
        temperature: 0.3,
      });
  
    return response.choices[0]
      .message.content;
  }
  
  // ======================================================
  // RAG Answer
  // ======================================================
  
  async function ragAnswer(query, retrievedDocs) {
  
    const context =
      retrievedDocs
        .map(doc => doc.text)
        .join("\n\n");
  
    const prompt = `
  Answer ONLY using the provided context.
  
  Context:
  ${context}
  
  Question:
  ${query}
  
  If the answer is not present in the
  context, say:
  "I don't know based on the provided documents."
  `;
  
    const response =
      await client.chat.completions.create({
  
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
  
    return response.choices[0]
      .message.content;
  }



// ======================================================
// Agentic RAG Pipeline
// ======================================================

async function agenticRag(query) {

    // ----------------------------------
    // Step 1 → Agent decides retrieval
    // ----------------------------------
  
    const retrievalNeeded =
      await shouldRetrieve(query);
  
    console.log(
      "\n========== AGENT DECISION ==========\n"
    );
  
    console.log(
      retrievalNeeded
        ? "Retrieval Required"
        : "No Retrieval Required"
    );
  
    // ----------------------------------
    // Step 2 → No retrieval path
    // ----------------------------------
  
    if (!retrievalNeeded) {
  
      console.log(
        "\n========== DIRECT GENERATION ==========\n"
      );
  
      const answer =
        await directAnswer(query);
  
      return answer;
    }
  
    // ----------------------------------
    // Step 3 → Retrieval path
    // ----------------------------------
  
    console.log(
      "\n========== SEMANTIC RETRIEVAL ==========\n"
    );
  
    const retrievedDocs =
      await retrieve(query);
  
    console.log(retrievedDocs);
  
    // ----------------------------------
    // Step 4 → Retrieval confidence
    // ----------------------------------
  
    const bestDistance =
      retrievedDocs[0]?.distance;
  
    // Lower L2 distance = more similar
    const retrievalFailed =
      bestDistance > 1.2;
  
    if (retrievalFailed) {
  
      console.log(
        "\n========== LOW RETRIEVAL CONFIDENCE ==========\n"
      );
  
      return "I don't know based on the provided documents.";
    }
  
    // ----------------------------------
    // Step 5 → Grounded generation
    // ----------------------------------
  
    console.log(
      "\n========== RAG GENERATION ==========\n"
    );
  
    const answer =
      await ragAnswer(
        query,
        retrievedDocs
      );
  
    return answer;
  }
  
  // ======================================================
  // Build Vector DB
  // ======================================================
  
  await buildIndex();
  
  // ======================================================
  // Run Examples
  // ======================================================
  
  const queries = [
  
    // Should NOT retrieve
    "What is recursion?",
  
    // Should retrieve
    "What is Tokamak's refund policy?",
  
    // Should retrieve
    "How long do refunds take?",
  
    // Retrieval should fail
    "What is Tokamak's Mars strategy?",
  ];
  
  for (const query of queries) {
  
    console.log(
      "\n=================================================="
    );
  
    console.log("\nQUERY:\n");
  
    console.log(query);
  
    const answer =
      await agenticRag(query);
  
    console.log(
      "\n========== FINAL ANSWER ==========\n"
    );
  
    console.log(answer);
  }