import { client } from "../llm.js";

import { logSection }
from "../utils/logger.js";


export async function bugAgent(code) {

    logSection("BUG AGENT");


    const response =
        await client.chat.completions.create({

            model: "openai/gpt-4.1-mini",

            max_tokens: 1024,

            messages: [

                {
                    role: "system",

                    content: `
You are a senior debugging engineer.

Your ONLY responsibility:
- detect logic bugs
- detect runtime issues
- detect bad practices

DO NOT analyze security.
`
                },

                {
                    role: "user",

                    content: `
Analyze this code:

${code}
`
                }
            ]
        });


    const result =
        response.choices[0].message.content;


    console.log("\nBUG REPORT:");
    console.log(result);


    return result;
}