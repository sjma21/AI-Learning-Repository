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


// -----------------------------------
// Documents
// -----------------------------------
const documents = [

    `
    Alice works at OpenAI.
    OpenAI partnered with Microsoft.
    Microsoft invested in OpenAI.
    `,
  
    `
    Bob works at Microsoft.
    Sam manages Alice.
    OpenAI develops AI systems.
    `,
  
    `
    Google competes with OpenAI.
    Google develops Gemini models.
    `,
  
  ];



// -----------------------------------
// Chunking
// -----------------------------------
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
  
  const chunks = documents.flatMap(
    doc => chunkText(doc)
  );
  
  console.log("\n========== CHUNKS ==========\n");
  
  console.log(chunks);


// -----------------------------------
// Extract Entities + Relationships
// -----------------------------------
async function extractGraphData(text) {

    const prompt = `
  Extract entities and relationships from this text.
  
  Return STRICT JSON format:
  
  {
    "entities": [],
    "relationships": [
      {
        "source": "",
        "relation": "",
        "target": ""
      }
    ]
  }
  
  Text:
  ${text}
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
  
        max_tokens: 300,
        temperature: 0,
      });
  
    const content =
      response.choices[0]
        .message.content;
  
    const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
    return JSON.parse(cleaned);
  }


// -----------------------------------
// Build Knowledge Graph
// -----------------------------------
const knowledgeGraph = {};

async function buildKnowledgeGraph() {

  for (const chunk of chunks) {

    const graphData =
      await extractGraphData(chunk);

    const relationships =
      graphData.relationships;

    for (const rel of relationships) {

      if (!knowledgeGraph[rel.source]) {
        knowledgeGraph[rel.source] = [];
      }

      knowledgeGraph[rel.source].push({
        relation: rel.relation,
        target: rel.target,
      });
    }
  }
}

// -----------------------------------
// Community Summaries
// -----------------------------------
async function generateCommunitySummaries() {

    const summaries = [];
  
    for (const entity in knowledgeGraph) {
  
      const relations =
        knowledgeGraph[entity];
  
      const relationText =
        relations.map(
          rel =>
            `${entity} ${rel.relation} ${rel.target}`
        ).join("\n");
  
      const prompt = `
  Summarize this knowledge community:
  
  ${relationText}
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
  
          max_tokens: 100,
          temperature: 0.2,
        });
  
      summaries.push({
        entity,
        summary:
          response.choices[0]
            .message.content,
      });
    }
  
    return summaries;
  }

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
      item => item.embedding
    );
  }

// -----------------------------------
// FAISS Index
// -----------------------------------
let index;

async function buildIndex() {

  const embeddings =
    await embedTexts(chunks);

  const dimension =
    embeddings[0].length;

  index = new IndexFlatL2(dimension);

  index.add(embeddings.flat());
}


// -----------------------------------
// Semantic Retrieval
// -----------------------------------
async function retrieve(query, topK = 2) {

    const [queryEmbedding] =
      await embedTexts([query]);
  
    const safeTopK =
      Math.min(topK, chunks.length);
  
    const result =
      index.search(queryEmbedding, safeTopK);
  
    const { labels } = result;
  
    return labels.map(
      idx => chunks[idx]
    );
  }

// -----------------------------------
// Graph Retrieval
// -----------------------------------
function graphRetrieve(query) {

    const graphFacts = [];
  
    for (const entity in knowledgeGraph) {
  
      if (
        query.toLowerCase()
          .includes(entity.toLowerCase())
      ) {
  
        const relations =
          knowledgeGraph[entity];
  
        for (const rel of relations) {
  
          graphFacts.push(
            `${entity} ${rel.relation} ${rel.target}`
          );
        }
      }
    }
  
    return graphFacts;
  }


// -----------------------------------
// Final Answer Generation
// -----------------------------------
async function generateAnswer(
    query,
    semanticChunks,
    graphFacts,
    summaries
  ) {
  
    const prompt = `
  Answer using:
  
  1. Semantic retrieval
  2. Graph relationships
  3. Community summaries
  
  Semantic Chunks:
  ${semanticChunks.join("\n")}
  
  Graph Facts:
  ${graphFacts.join("\n")}
  
  Community Summaries:
  ${summaries.map(
    s => s.summary
  ).join("\n")}
  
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
// Full GraphRAG Pipeline
// -----------------------------------
async function graphRag(query) {

    // Build graph
    await buildKnowledgeGraph();
  
    console.log(
      "\n========== KNOWLEDGE GRAPH ==========\n"
    );
  
    console.log(knowledgeGraph);
  
    // Community summaries
    const summaries =
      await generateCommunitySummaries();
  
    console.log(
      "\n========== COMMUNITY SUMMARIES ==========\n"
    );
  
    console.log(summaries);
  
    // Vector index
    await buildIndex();
  
    // Semantic retrieval
    const semanticChunks =
      await retrieve(query);
  
    // Graph retrieval
    const graphFacts =
      graphRetrieve(query);
  
    console.log(
      "\n========== SEMANTIC RETRIEVAL ==========\n"
    );
  
    console.log(semanticChunks);
  
    console.log(
      "\n========== GRAPH RETRIEVAL ==========\n"
    );
  
    console.log(graphFacts);
  
    // Final answer
    const answer =
      await generateAnswer(
        query,
        semanticChunks,
        graphFacts,
        summaries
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
  
    console.log(
      "\n========== FINAL ANSWER ==========\n"
    );
  
    console.log(answer);
  
  })();