import readline from "readline";

import { chat, extractSemanticMemory } from "./llm.js";

import {
  createConversation,
  addMessage,
  getRecentMessages,
  storeEpisodicMemory,
  retrieveRelevantMemories,
  shouldStoreMemory,
  storeSemanticMemory,
  getSemanticMemories,
  maybeSummarizeConversation,
  getLatestSummary,
} from "./memory.js";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function ask(query) {
  return new Promise((resolve) => {
    rl.question(query, resolve);
  });
}

function logMemoryState(label, data) {
  console.log(`\n${"─".repeat(50)}`);
  console.log(`[${label}]`);
  if (!data || (Array.isArray(data) && data.length === 0)) {
    console.log("  (empty)");
  } else {
    console.log(JSON.stringify(data, null, 2));
  }
  console.log("─".repeat(50));
}

async function main() {
  console.log("Episodic Memory Agent Started");

  const conversationId =
    await createConversation();

  console.log(
    "Conversation ID:",
    conversationId
  );

  let summary =
    await getLatestSummary(
      conversationId
    );

  while (true) {
    const input = await ask("\nYou: ");

    await addMessage(
      conversationId,
      "user",
      input
    );

    // Extract and store semantic memory
    const semantic =
      await extractSemanticMemory(input);

    if (semantic.store) {
      await storeSemanticMemory(
        conversationId,
        semantic.key,
        semantic.value
      );
    }

    // Retrieve all three memory layers
    const memories =
      await retrieveRelevantMemories(input);

    const semanticMemories =
      await getSemanticMemories(
        conversationId
      );

    const recentMessages =
      await getRecentMessages(
        conversationId
      );

    // Log all memory layers
    logMemoryState(
      "Working Memory (recent messages)",
      recentMessages
    );

    logMemoryState(
      "Episodic Memory (relevant past)",
      memories.map((m) => ({
        content: m.content,
        distance: m.distance,
      }))
    );

    logMemoryState(
      "Semantic Memory (user facts)",
      semanticMemories.map((m) => ({
        key: m.memory_key,
        value: m.memory_value,
      }))
    );

    if (semantic.store) {
      console.log(
        "\n[Semantic Memory Stored]",
        semantic
      );
    }

    const memoryContext = memories
      .map((m) => `- ${m.content}`)
      .join("\n");

    const semanticContext =
      semanticMemories
        .map(
          (m) =>
            `${m.memory_key}: ${m.memory_value}`
        )
        .join("\n");

    const messages = [
      {
        role: "system",
        content: `
You are a helpful AI assistant.

Conversation Summary:
${summary}

Semantic User Facts:
${semanticContext}

Relevant Episodic Memories:
${memoryContext}
`,
      },

      ...recentMessages,
    ];

    const response =
      await chat(messages);

    console.log(
      "\nAssistant:",
      response
    );

    await addMessage(
      conversationId,
      "assistant",
      response
    );

    // Store valuable memories
    if (
      shouldStoreMemory(input)
    ) {
      await storeEpisodicMemory(
        conversationId,
        input
      );
    }

    // Trigger summarization and refresh summary
    await maybeSummarizeConversation(
      conversationId
    );

    summary =
      await getLatestSummary(
        conversationId
      );
  }
}

main();
