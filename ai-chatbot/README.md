# AI Chatbot — OpenRouter + LangChain + LangSmith

Production-style streaming chatbot with SSE, conversation memory, abort support, and LangSmith observability.

## Quick start

```bash
cd ai-chatbot
cp .env.example .env
# Edit .env with OPENROUTER_API_KEY and LANGCHAIN_API_KEY
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture

```
server.js          → Express bootstrap
src/routes/        → HTTP + SSE headers
src/services/      → Stream orchestration
src/llm/           → LangChain ChatOpenAI (OpenRouter)
src/utils/         → SSE helpers, structured logging
src/middleware/    → Request logging, error handler
public/            → Vanilla frontend (Fetch streaming + SSE parser)
```

## LangSmith

Set in `.env`:

- `LANGCHAIN_TRACING_V2=true`
- `LANGCHAIN_API_KEY` — from [smith.langchain.com](https://smith.langchain.com)
- `LANGCHAIN_PROJECT` — groups runs in the dashboard

Each `model.stream()` call creates a trace with latency, token usage, inputs/outputs, and nested spans. View them under your project in the LangSmith UI.

## API

`POST /stream`

```json
{
  "messages": [
    { "role": "user", "content": "Hello" }
  ]
}
```

Response: `text/event-stream` with events `status`, `token`, `done`, `error`.
