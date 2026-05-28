# AI Training — Learning Repository

A hands-on learning repo covering core AI/LLM engineering concepts, from first API calls to production-grade agent systems. Each folder is an isolated, runnable mini-project.

---

## Modules

| Module | Concept | Stack |
|---|---|---|
| `Initial_Learning/` | Tokens, batching, prompt I/O, basic completions | OpenAI / Anthropic SDK |
| `Streaming-Demo/` | Server-sent events (SSE), real-time LLM streaming | Node.js + Express |
| `ai-chatbot/` | Multi-turn chat with streaming UI | Node.js + OpenRouter |
| `Embeddings/` | Semantic search, vector search, hybrid search, re-ranking | FAISS, pgvector, Cohere |
| `RAG_Retrieval_Tuning/` | RAG pipeline, PDF/HTML preprocessing, chunking | LangChain, pdf-parse |
| `multimodal-rag/` | RAG over images and documents | Google Gemini |
| `gemini-vision-demo/` | Vision / image understanding with multimodal models | Google Gemini |
| `tool-calling-agent/` | LLM tool/function calling, agentic loops | OpenAI |
| `agent-system/` | Structured agent system with planning | OpenAI |
| `multi-agent/` | Multi-agent collaboration patterns | OpenAI |
| `memory-agent/` | Persistent agent memory backed by a database | OpenAI + PostgreSQL |
| `custom-mcp-server/` | Building a custom MCP server (GitHub + Browser tools) | TypeScript, MCP SDK |
| `ai-cache-playground/` | Prompt caching strategies and cache hit analysis | Anthropic SDK |
| `Safety_Gaurd/` | Production AI safety: guardrails, PII, injection defense, audit logs | Node.js + TypeScript |

---

## Concepts Covered

- **Fundamentals** — Tokens, context windows, prompt design, input/output cost estimation, batch processing
- **Streaming** — Real-time token streaming via SSE from backend to browser
- **Embeddings & Vector Search** — Dense embeddings, FAISS index, pgvector, hybrid BM25 + vector search, Cohere re-ranking
- **RAG (Retrieval-Augmented Generation)** — Document chunking, PDF/HTML preprocessing, retrieval tuning, citation verification
- **Multimodal** — Image understanding, multimodal RAG with Gemini
- **Tool Calling** — Function/tool definitions, structured output, agentic loops with tool use
- **Agent Architectures** — Single agents, multi-agent collaboration, planning, orchestration
- **Memory** — Persistent conversation memory stored in a SQL database
- **MCP (Model Context Protocol)** — Building custom MCP servers exposing GitHub and browser automation tools to Claude
- **Prompt Caching** — Cache-read vs cache-write tokens, measuring cache hit rates, cost reduction
- **AI Safety & Guardrails** — Prompt injection detection, PII redaction, content moderation, RAG security, human approval gates, audit logging, rate limiting, denial-of-wallet protection

---

## Project Structure

```
AI-Training/
├── Initial_Learning/        # First API calls, tokens, batching
├── Streaming-Demo/          # SSE streaming server
├── ai-chatbot/              # Full chat UI with streaming
├── Embeddings/              # FAISS, pgvector, Cohere, hybrid search
├── RAG_Retrieval_Tuning/    # RAG pipeline + document preprocessing
├── multimodal-rag/          # Image + document RAG (Gemini)
├── gemini-vision-demo/      # Vision model demo
├── tool-calling-agent/      # Tool/function calling agent
├── agent-system/            # Structured agent with planning
├── multi-agent/             # Multi-agent collaboration
├── memory-agent/            # DB-backed persistent memory
├── custom-mcp-server/       # Custom MCP server (TypeScript)
├── ai-cache-playground/     # Prompt caching exploration
└── Safety_Gaurd/            # Production safety & guardrails system
```

---

## Getting Started

Each module has its own `package.json` and `.env`. To run any module:

```bash
cd <module-folder>
cp .env.example .env    # fill in your API keys
npm install
node index.js           # or see module README for the exact command
```

### Common API Keys needed

| Key | Used by |
|---|---|
| `OPENAI_API_KEY` | Most modules |
| `ANTHROPIC_API_KEY` | `ai-cache-playground`, `Safety_Gaurd` |
| `GOOGLE_API_KEY` / `GEMINI_API_KEY` | `gemini-vision-demo`, `multimodal-rag` |
| `COHERE_API_KEY` | `Embeddings/CohereSearch.js`, `Embeddings/Reranking.js` |
| `OPENROUTER_API_KEY` | `ai-chatbot` |
| `GITHUB_TOKEN` | `custom-mcp-server` |

---

## Notable Highlights

- **`Safety_Gaurd/`** is a production-ready reference implementation with a full guardrail pipeline — good for understanding what AI safety looks like in a real backend.
- **`custom-mcp-server/`** shows how to extend Claude's capabilities by building your own MCP server with GitHub and browser automation tools.
- **`Embeddings/`** covers four different search strategies side-by-side: plain semantic search, FAISS, pgvector, and hybrid with re-ranking.
- **`memory-agent/`** demonstrates persistent memory using PostgreSQL so conversations survive across sessions.

---

## Tech Stack

- **Runtime**: Node.js (ESM), TypeScript
- **LLM Providers**: OpenAI, Anthropic Claude, Google Gemini, OpenRouter
- **Vector / Search**: FAISS, pgvector, Cohere
- **RAG**: LangChain, pdf-parse, cheerio
- **Frameworks**: Express.js
- **Other**: MCP SDK, Docker (Safety_Gaurd), Redis (Safety_Gaurd)
