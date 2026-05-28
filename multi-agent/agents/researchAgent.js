import { client } from "../llm.js";

import { wikipediaTool }
from "../tools/wikipediaTool.js";

import { logSection }
from "../utils/logger.js";


export async function researchAgent(task) {

    logSection("RESEARCH AGENT");


    console.log("Research Task:");
    console.log(task);


    // REAL RETRIEVAL

    const retrieval =
        await wikipediaTool.search("Redis");


    console.log("\nRetrieved Data:");
    console.log(retrieval);


    const response =
        await client.chat.completions.create({

            model: "openai/gpt-4.1-mini",

            max_tokens: 1024,

            messages: [

                {
                    role: "system",

                    content: `
You are a research specialist.

Your responsibilities:
- retrieve information
- summarize concepts
- explain best practices
- provide architecture insights

DO NOT:
- write implementation code
- generate production code
- provide full code examples

That is the responsibility
of the Coding Agent.

Return ONLY research findings.
`
                },

                {
                    role: "user",

                    content: `
Task:
${task}

Retrieved Information:
${JSON.stringify(retrieval, null, 2)}
`
                }
            ]
        });


    const findings =
        response.choices[0].message.content;


    console.log("\nResearch Findings:");
    console.log(findings);


    return findings;
}