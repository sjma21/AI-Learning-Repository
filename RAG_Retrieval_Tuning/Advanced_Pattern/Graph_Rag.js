import "dotenv/config";
import OpenAI from "openai";
import pkg from "faiss-node";

const { IndexFlatL2 } = pkg;

// -----------------------------------
// OpenAI Setup
// -----------------------------------
const apiKey = process.env.OPENROUTER_API_KEY;

if (!apiKey) {
  throw new Error("Missing OPENROUTER_API_KEY");
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});


const documents = [
    "Alice works at OpenAI.",
  
    "OpenAI partnered with Microsoft.",
  
    "Microsoft invested in OpenAI.",
  
    "Bob works at Microsoft.",
  
    "Sam manages Alice.",
  
    "OpenAI develops artificial intelligence systems.",
  ];


// -----------------------------------
// Knowledge Graph
// -----------------------------------
const graph = {

    Alice: [
      {
        relation: "works_at",
        target: "OpenAI",
      },
    ],
  
    OpenAI: [
      {
        relation: "partnered_with",
        target: "Microsoft",
      },
  
      {
        relation: "develops",
        target: "AI Systems",
      },
    ],
  
    Microsoft: [
      {
        relation: "invested_in",
        target: "OpenAI",
      },
    ],
  
    Sam: [
      {
        relation: "manages",
        target: "Alice",
      },
    ],
  
    Bob: [
      {
        relation: "works_at",
        target: "Microsoft",
      },
    ],
  };

// -----------------------------------
// Embeddings
// -----------------------------------
async function embedTexts(texts) {

    const response =
      await client.embeddings.create({
        model: "text-embedding-3-small",
        input: texts,
      });
  
    return response.data.map(
      (item) => item.embedding
    );
  }


// -----------------------------------
// FAISS Index
// -----------------------------------
let index;

let docStore = [];

async function buildIndex() {

  const embeddings =
    await embedTexts(documents);

  const dimension =
    embeddings[0].length;

  index = new IndexFlatL2(dimension);

  docStore = documents;

  // FAISS expects flat array
  index.add(embeddings.flat());
}

// -----------------------------------
// Semantic Retrieval
// -----------------------------------
async function retrieve(query, topK = 2) {

    const [queryEmbedding] =
      await embedTexts([query]);
  
    const safeTopK =
      Math.min(topK, docStore.length);
  
    const result =
      index.search(queryEmbedding, safeTopK);
  
    const { labels, distances } = result;
  
    return labels.map((idx, i) => ({
      text: docStore[idx],
      distance: distances[i],
    }));
  }

// -----------------------------------
// Graph Traversal
// -----------------------------------
function traverseGraph(query) {

    const relatedFacts = [];
  
    // Check if query mentions entities
    for (const entity in graph) {
  
      if (
        query.toLowerCase()
        .includes(entity.toLowerCase())
      ) {
  
        const relations = graph[entity];
  
        for (const rel of relations) {
  
          relatedFacts.push(
            `${entity} ${rel.relation} ${rel.target}`
          );
        }
      }
    }
  
    return relatedFacts;
  }


// -----------------------------------
// Build Final Context
// -----------------------------------
async function buildContext(query) {

    // Semantic retrieval
    const retrievedDocs =
      await retrieve(query);
  
    // Graph retrieval
    const graphFacts =
      traverseGraph(query);
  
    return {
      retrievedDocs,
      graphFacts,
    };
  }


  // -----------------------------------
// Generate Answer
// -----------------------------------
async function generateAnswer(
    query,
    retrievedDocs,
    graphFacts
  ) {
  
    const semanticContext =
      retrievedDocs
        .map(doc => doc.text)
        .join("\n");
  
    const graphContext =
      graphFacts.join("\n");
  
    const prompt = `
  Answer the question using BOTH:
  
  1. Semantic context
  2. Graph relationships
  
  Semantic Context:
  ${semanticContext}
  
  Graph Relationships:
  ${graphContext}
  
  Question:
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
  
        max_tokens: 200,
        temperature: 0.2,
      });
  
    return response.choices[0]
      .message.content;
  }


// -----------------------------------
// Full Graph RAG Pipeline
// -----------------------------------
async function graphRag(query) {

    await buildIndex();
  
    const {
      retrievedDocs,
      graphFacts,
    } = await buildContext(query);
  
    console.log("\n========== RETRIEVED DOCS ==========\n");
  
    console.log(retrievedDocs);
  
    console.log("\n========== GRAPH FACTS ==========\n");
  
    console.log(graphFacts);
  
    const answer =
      await generateAnswer(
        query,
        retrievedDocs,
        graphFacts
      );
  
    return answer;
  }



// -----------------------------------
// Run
// -----------------------------------
(async () => {

    const query =
      "Which company partnered with Alice's company?";
  
    const answer =
      await graphRag(query);
  
    console.log("\n========== FINAL ANSWER ==========\n");
  
    console.log(answer);
  
  })();