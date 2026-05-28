import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();

app.use(express.json());

const __filename =
  fileURLToPath(import.meta.url);

const __dirname =
  path.dirname(__filename);

app.use(
  express.static(
    path.join(__dirname, "public")
  )
);

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,

  baseURL:
    "https://openrouter.ai/api/v1",
});

app.post("/stream", async (req, res) => {

  try {

    const { messages } = req.body;

    if (
      !messages ||
      !Array.isArray(messages)
    ) {
      return res.status(400).json({
        error: "Messages array required",
      });
    }

    // REAL SSE HEADERS
    res.setHeader(
      "Content-Type",
      "text/event-stream"
    );

    res.setHeader(
      "Cache-Control",
      "no-cache"
    );

    res.setHeader(
      "Connection",
      "keep-alive"
    );

    // optional but useful
    res.flushHeaders?.();

    // send initial status
    res.write(
      `event: status\n`
    );

    res.write(
      `data: thinking\n\n`
    );

    res.write(
      `event: status\n`
    );

    res.write(
      `data: calling_tool\n\n`
    );

    const stream =
      await client.chat.completions.create({
        model: "openai/gpt-4.1-mini",

        stream: true,
        max_tokens:1024,
        messages: [
          {
            role: "system",
            content:
              "You are a helpful AI assistant.",
          },

          ...messages,
        ],
      });

    // notify streaming started
    res.write(
      `event: status\n`
    );

    res.write(
      `data: streaming_started\n\n`
    );

    for await (const chunk of stream) {

      const token =
        chunk.choices?.[0]?.delta?.content || "";

      if (token) {

        // SSE token event
        res.write(
          `event: token\n`
        );

        res.write(
          `data: ${JSON.stringify(token)}\n\n`
        );
      }
    }

    // completion event
    res.write(
      `event: done\n`
    );

    res.write(
      `data: complete\n\n`
    );

    res.end();

  } catch (error) {

    console.error(error);

    res.write(
      `event: error\n`
    );

    res.write(
      `data: streaming_failed\n\n`
    );

    res.end();
  }
});

app.listen(process.env.PORT, () => {

  console.log(
    `Server running at http://localhost:${process.env.PORT}`
  );
});