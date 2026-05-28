import "dotenv/config";
import OpenAI from "openai";

const apiKey =
  process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY;

if (!apiKey) {
  throw new Error("Missing API key");
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,
});


// Sample Corpus :
const documents = [
    "I love playing football",
     "Artificial intelligence is transforming technology",
     "The dog is running in the park",
     "Machine learning enables predictive systems",
     "Cats are very independent animals",
];

async function embedTexts(texts){
    const response = await client.embeddings.create({
        model : "text-embedding-3-small",
        input : texts,
    });

    return response.data.map((item) => item.embedding);
}

// cosine similarity:

function cosineSimilarity(vecA, vecB){
    let dot = 0.0;
    let normA = 0.0;
    let normB = 0.0;


    for (let i = 0; i < vecA.length; i++) {
        dot += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
      }
    
      return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Build Index:

let index = [];

async function buildIndex() {

    const embeddings = await embedTexts(documents);
    index = documents.map((doc,i)=>({
        text : doc,
        embedding : embeddings[i]
    }))
}

export async function search(query , topK=3){
    const [queryEmbedding] = await embedTexts([query]);
    
    const results = index.map((item)=>{
        const score = cosineSimilarity(queryEmbedding , item.embedding);
        return {
            text : item.text,
            score
        }
    })

    results.sort((a,b)=>b.score - a.score);

    return results.slice(0,topK);
}


(
    async ()=>{
        await buildIndex();
        const query = "How AI is changing the world";

        const results = await search(query);

        console.log("Query :" , query);
        console.log("Results:");
        console.log(results);
    }
)()