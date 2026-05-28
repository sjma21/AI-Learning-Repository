import OpenAI from "openai";
import dotenv from "dotenv";

import { tools } from "./tools/index.js";
import { executeTool } from "./tools/executeTool.js";

dotenv.config();

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function main() {

  const messages = [
    {
      role: "user",
      content: "What is the weather of delhi?",
    
    },
  ];

  try {

    // FIRST LLM CALL
    const response =
      await client.chat.completions.create({

        model: "openai/gpt-4.1-mini",

        max_tokens: 1024,

        messages,

        tools,
      });

    const assistantMessage =
      response.choices[0].message;

    console.log("\nASSISTANT MESSAGE:\n");

    console.dir(assistantMessage, {
      depth: null,
    });

    // ADD ASSISTANT MESSAGE
    messages.push(assistantMessage);

    // CHECK TOOL CALLS
    if (assistantMessage.tool_calls) {

      for (const toolCall of assistantMessage.tool_calls) {

        console.log("\nTOOL CALL DETECTED:\n");

        console.dir(toolCall, {
          depth: null,
        });

        // EXECUTE TOOL
        const toolResult =
          await executeTool(toolCall);

        console.log("\nTOOL RESULT:\n");

        console.dir(toolResult, {
          depth: null,
        });

        // ADD TOOL RESULT TO CHAT
        messages.push({
          role: "tool",

          tool_call_id: toolCall.id,

          content: JSON.stringify(toolResult),
        });
      }

      // SECOND LLM CALL
      const finalResponse =
        await client.chat.completions.create({

          model: "openai/gpt-4.1-mini",

          max_tokens: 1024,

          messages,
        });

      console.log("\nFINAL RESPONSE:\n");

      console.log(
        finalResponse.choices[0].message.content
      );
    }

  } catch (error) {

    console.error(
      "\nERROR:\n",
      error.message
    );

    if (error.response) {
      console.error(error.response.data);
    }
  }
}

main();