import "dotenv/config";
import OpenAI from "openai";
import { z } from "zod";

const apiKey = process.env.OPENROUTER_API_KEY;

const client = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey,
});

const Schema = z.object({
    title : z.string(),
    summary : z.string(),
    tags : z.array(z.string())

});

async function callLLM(prompt){
    const res = await client.chat.completions.create({
        model: "openai/gpt-oss-120b:free",
        temperature: 1,
        messages: [{ role: "user", content: prompt }],
    });
    return res.choices[0]?.message?.content ?? "";
}

function safeParse(text) {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

async function generatedStructured(input , retries = 3) {
    let errorMessage = "";
    for (let i =0; i<= retries; i++){

      const prompt = `
      Explain the answer and also return JSON:
        {
        "title" : ""
        "summary" : ""
         "tags" : []

      Rules -
      - No extra tags
      - No extra explaination
      - tags must be array of strings
      }

      ${errorMessage ? `Previous Message : ${errorMessage}`: ""} 

      Input : 
      ${input}
      `

      const output = await callLLM(prompt);

      const parsed = safeParse(output)

      if(!parsed){
        errorMessage = "Invalid JSON Format"
        continue;
      }
        
      const result = Schema.safeParse(parsed);

      if(result.success){
        return result.data;
      }

      errorMessage = result.error.issues.map(e=> `${e.path.join(".")} - ${e.message}`)

      throw new Error("Structure output failure after retries.")
    }
    
}


const evalSet = [
  {
    input: "React is a JavaScript library for building user interfaces. It is maintained by Meta.",
    expected: { title: "React", tags: ["react", "javascript", "ui"] },
  },
  {
    input: "Python is a high-level programming language known for readability and simplicity.",
    expected: { title: "Python", tags: ["python", "programming"] },
  },
  {
    input: "Docker lets you package applications into containers for consistent deployment.",
    expected: { title: "Docker", tags: ["docker", "containers", "devops"] },
  },
  {
    input: "Git is a distributed version control system used to track changes in source code.",
    expected: { title: "Git", tags: ["git", "version control"] },
  },
  {
    input: "Node.js is a JavaScript runtime built on Chrome's V8 engine for server-side code.",
    expected: { title: "Node.js", tags: ["node", "javascript", "backend"] },
  },
  {
    input: "TypeScript is a strongly typed superset of JavaScript that compiles to plain JS.",
    expected: { title: "TypeScript", tags: ["typescript", "javascript"] },
  },
  {
    input: "Kubernetes automates deployment and scaling of containerized applications.",
    expected: { title: "Kubernetes", tags: ["kubernetes", "containers", "devops"] },
  },
  {
    input: "Machine learning enables systems to learn from data without being explicitly programmed.",
    expected: { title: "Machine Learning", tags: ["machine learning", "ai"] },
  },
];

async function main() {
  let passed = 0;
  for (const test of evalSet) {
    try {
      const result = await generatedStructured(test.input);

      const titleMatch = result.title.toLowerCase().includes(test.expected.title.toLowerCase());
      const hasTags = Array.isArray(result.tags) && result.tags.length > 0;
      const hasSummary = typeof result.summary === "string" && result.summary.length > 0;
      const pass = titleMatch && hasTags && hasSummary;

      if (pass) passed++;
      console.log({ input: test.input.trim(), output: result, pass });
    } catch (err) {
      console.log({ input: test.input.trim(), error: err.message, pass: false });
    }
  }
  console.log(`\nResult: ${passed}/${evalSet.length} passed`);
}

main();
