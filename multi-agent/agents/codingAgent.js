import { client } from "../llm.js";

import { logSection }
from "../utils/logger.js";


export async function codingAgent(
    task,
    research
) {

    logSection("CODING AGENT");


    const response =
        await client.chat.completions.create({

            model: "openai/gpt-4.1-mini",

            max_tokens: 1024,

            messages: [

                {
                    role: "system",

                    content: `
You are a senior software engineer.

Generate clean,
production-style Node.js code.
`
                },

                {
                    role: "user",

                    content: `
Task:
${task}

Research Findings:
${research}
`
                }
            ]
        });


    const code =
        response.choices[0].message.content;


    console.log("\nGenerated Code:");
    console.log(code);


    return code;
}