import "dotenv/config";

import { ChatOpenAI } from "@langchain/openai";

import { OpenAIEmbeddings }
from "@langchain/openai";

import { RecursiveCharacterTextSplitter }
from "@langchain/textsplitters";

import { MemoryVectorStore }
from "@langchain/classic/vectorstores/memory";

import { createRetrievalChain }
from "@langchain/classic/chains/retrieval";

import { createStuffDocumentsChain }
from "@langchain/classic/chains/combine_documents";

import { ChatPromptTemplate }
from "@langchain/core/prompts";

// -----------------------------------
// LLM
// -----------------------------------

const llm = new ChatOpenAI({

    model: "gpt-4.1-mini",
  
    temperature: 0.2,

    maxTokens: 1024,

    configuration: {
      baseURL: "https://openrouter.ai/api/v1",
  
      apiKey:
        process.env.OPENROUTER_API_KEY,
    },
  });

// -----------------------------------
// Documents
// -----------------------------------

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
    analytics infrastructure.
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

// -----------------------------------
// Chunking
// -----------------------------------

const splitter =
  new RecursiveCharacterTextSplitter({

    chunkSize: 100,

    chunkOverlap: 20,
  });

const splitDocs =
  await splitter.createDocuments(
    documents
  );

console.log(
  "\n========== CHUNKS ==========\n"
);

console.log(splitDocs);


// -----------------------------------
// Embeddings
// -----------------------------------

const embeddings =
  new OpenAIEmbeddings({

    model: "text-embedding-3-small",

    configuration: {
      baseURL:
        "https://openrouter.ai/api/v1",

      apiKey:
        process.env.OPENROUTER_API_KEY,
    },
  });

// -----------------------------------
// Vector Store
// -----------------------------------

const vectorStore =
  await MemoryVectorStore.fromDocuments(
    splitDocs,
    embeddings
  );

// -----------------------------------
// Retriever
// -----------------------------------

const retriever =
  vectorStore.asRetriever(2);


// -----------------------------------
// Prompt
// -----------------------------------

const prompt =
  ChatPromptTemplate.fromTemplate(`

Answer the question ONLY
from the provided context.

Context:
{context}

Question:
{input}

If answer is unavailable,
say:
"I don't know."
`);


// -----------------------------------
// Document Chain
// -----------------------------------

const documentChain =
  await createStuffDocumentsChain({

    llm,

    prompt,
  });


  // -----------------------------------
// Retrieval Chain
// -----------------------------------

const retrievalChain =
await createRetrievalChain({

  retriever,

  combineDocsChain:
    documentChain,
});

// -----------------------------------
// Query
// -----------------------------------

const query =
  "What is my name?";

const response =
  await retrievalChain.invoke({

    input: query,
  });

console.log(
  "\n========== RESPONSE ==========\n"
);

console.log(response.answer);