import { client } from "./llm.js";

import {
    toolRegistry,
    toolDefinitions
} from "./registry/tools.js";

import { summarizeOldSteps } from "./utils/summarize.js";


const MAX_STEPS = 5;

// CONTEXT OVERFLOW — compress when message count exceeds this
const CONTEXT_COMPRESS_THRESHOLD = 10;


export async function runAgent(userGoal) {

    let messages = [
        {
            role: "system",
            content: `
You are an AI agent.

Solve tasks step-by-step.

Use tools when required.
`
        },
        {
            role: "user",
            content: userGoal
        }
    ];

    // RUNAWAY LOOP — track last seen tool call to detect repeated identical calls
    let lastToolSignature = null;
    let identicalToolCount = 0;


    for (let step = 1; step <= MAX_STEPS; step++) {

        console.log(`\n========== STEP ${step} ==========`);


        // CONTEXT OVERFLOW — summarize old steps before they push out useful context
        if (messages.length > CONTEXT_COMPRESS_THRESHOLD) {
            messages = await summarizeOldSteps(messages);
        }


        // PROVIDER DEGRADATION — retry LLM call once on transient failure
        let response;

        try {

            response = await client.chat.completions.create({
                model: "openai/gpt-4.1-mini",
                max_tokens: 1024,
                messages,
                tools: toolDefinitions
            });

        } catch (llmError) {

            console.warn("\n[LLM ERROR] Provider issue, retrying once...", llmError.message);

            try {

                response = await client.chat.completions.create({
                    model: "openai/gpt-4.1-mini",
                    max_tokens: 1024,
                    messages,
                    tools: toolDefinitions
                });

            } catch (retryError) {

                console.error("\n[LLM FAILED] Provider unavailable after retry:", retryError.message);

                return "Agent stopped: LLM provider unavailable";
            }
        }


        const message = response.choices[0].message;

        messages.push(message);

        console.log("\nMODEL:");
        console.log(message);


        // FALSE COMPLETION — verify content is non-empty before accepting as final answer
        if (!message.tool_calls) {

            if (!message.content || message.content.trim().length === 0) {

                console.warn("\n[FALSE COMPLETION] Model returned empty content, continuing...");
                continue;
            }

            console.log("\nFINAL ANSWER:");
            console.log(message.content);

            return message.content;
        }


        // RUNAWAY LOOP — detect if the model keeps calling the same tool with the same args
        const toolSignature = JSON.stringify(
            message.tool_calls.map(tc => ({
                name: tc.function.name,
                args: tc.function.arguments
            }))
        );

        if (toolSignature === lastToolSignature) {

            identicalToolCount++;

            if (identicalToolCount >= 2) {

                console.warn("\n[RUNAWAY LOOP] Same tool called 3 times in a row, stopping.");

                return "Agent stopped: detected runaway loop";
            }

        } else {

            identicalToolCount = 0;
            lastToolSignature = toolSignature;
        }


        // TOOL EXECUTION
        for (const toolCall of message.tool_calls) {

            const toolName = toolCall.function.name;

            const args = JSON.parse(toolCall.function.arguments);

            console.log(`\nTOOL CALL: ${toolName}`);
            console.log(args);

            const tool = toolRegistry[toolName];

            if (!tool) {

                messages.push({
                    role: "tool",
                    tool_call_id: toolCall.id,
                    content: JSON.stringify({ error: "Tool not found" })
                });

                continue;
            }


            // TOOL FAILURE — retry once, then surface error to the model
            let result;

            try {

                result = await tool.execute(args);

            } catch (toolError) {

                console.warn(`\n[TOOL ERROR] ${toolName} failed: ${toolError.message}. Retrying once...`);

                try {

                    result = await tool.execute(args);

                } catch (retryError) {

                    console.error(`\n[TOOL FAILED] ${toolName} failed after retry:`, retryError.message);

                    result = {
                        success: false,
                        error: `Tool "${toolName}" is unavailable: ${retryError.message}`
                    };
                }
            }

            console.log("\nTOOL RESULT:");
            console.log(result);

            messages.push({
                role: "tool",
                tool_call_id: toolCall.id,
                content: JSON.stringify(result)
            });
        }
    }


    console.log("\nMAX STEPS REACHED");

    return "Stopped after max steps";
}
