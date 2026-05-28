import { client } from "../llm.js";

import { logSection }
from "../utils/logger.js";


export async function securityAgent(code) {

    logSection("SECURITY AGENT");


    const response =
        await client.chat.completions.create({

            model: "openai/gpt-4.1-mini",

            max_tokens: 1024,

            messages: [

                {
                    role: "system",

                    content: `
You are a security engineer.

Your ONLY responsibility:
- detect vulnerabilities
- detect injection risks
- detect auth/security flaws

DO NOT analyze generic bugs.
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


    console.log("\nSECURITY REPORT:");
    console.log(result);


    return result;
}