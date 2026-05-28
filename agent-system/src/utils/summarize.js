import { client } from "../llm.js";

// CONTEXT OVERFLOW — summarize old tool turns when transcript grows long
export async function summarizeOldSteps(messages) {

    const systemMsg = messages[0];
    const userMsg = messages[1];
    const tail = messages.slice(-4);

    const middle = messages.slice(2, -4);

    if (middle.length === 0) return messages;

    const summaryPrompt = middle
        .map(m => `[${m.role}]: ${typeof m.content === "string" ? m.content : JSON.stringify(m.content)}`)
        .join("\n");

    const summaryResponse = await client.chat.completions.create({
        model: "openai/gpt-4.1-mini",
        max_tokens: 256,
        messages: [
            {
                role: "user",
                content: `Summarize these agent steps in 2-3 sentences:\n\n${summaryPrompt}`
            }
        ]
    });

    const summary = summaryResponse.choices[0].message.content;

    console.log("\n[CONTEXT COMPRESSED] Summary of earlier steps:");
    console.log(summary);

    return [
        systemMsg,
        userMsg,
        { role: "assistant", content: `[Earlier steps summary]: ${summary}` },
        ...tail
    ];
}
