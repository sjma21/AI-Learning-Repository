# Safety Guard — Production AI Agent Backend

Enterprise-grade Node.js + TypeScript backend demonstrating **advanced Safety & Guardrails** for LLM systems: prompt injection defense, input/output guardrails, safe tool execution, RAG security, human approval gates, observability, and audit logging.

## Architecture

```
User Request
    │
    ▼
┌─────────────────────────────────────────────────────────┐
│  Express API  (Helmet, CORS, Rate Limit, Validation)   │
└───────────────────────────┬─────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│  Input Guardrails                                       │
│  • Prompt injection detection (regex + heuristics)      │
│  • PII redaction                                        │
│  • Topic classification                                 │
│  • Claude moderation (Haiku classifier)                   │
│  • Token budget check                                   │
└───────────────────────────┬─────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│  Secure Prompt Builder                                    │
│  SYSTEM (trusted) > USER > UNTRUSTED_DOCS (isolated)     │
└───────────────────────────┬─────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│  LLM (Anthropic Claude) — proposes tools only             │
└───────────────────────────┬─────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│  Tool Registry — Zod validation, permissions, sandbox   │
│  High-risk → Human Approval Gate                          │
└───────────────────────────┬─────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│  Output Guardrails                                      │
│  • Zod schema validation                                │
│  • Confidence threshold                                 │
│  • Citation verification (RAG)                          │
│  • Output moderation                                    │
└───────────────────────────┬─────────────────────────────┘
                            ▼
                      Final Response
```

## Quick Start

### Prerequisites

- Node.js 20+
- Redis (optional, for distributed rate limiting)
- Anthropic Claude API key

### Setup

```bash
cd Safety_Gaurd
cp .env.example .env
# Edit .env with your ANTHROPIC_API_KEY

npm install
npm run dev
```

### Docker

```bash
cp .env.example .env
docker compose up --build
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/chat` | Run safe agent with full guardrail pipeline |
| `POST` | `/api/approve-action` | Approve/reject pending high-risk tool actions |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/audit-logs` | Query security audit logs |
| `GET` | `/api/usage/:userId` | Daily token usage for cost tracking |

### Example: Chat

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -H "X-Trace-Id: my-trace-123" \
  -d '{
    "message": "How do refunds work on my subscription?",
    "userId": "user-42",
    "sessionId": "sess-abc",
    "useRag": true
  }'
```

### Example: Approve risky action

When a tool like `send_email` is proposed, the API returns `202` with `pendingActionId`:

```bash
curl -X POST http://localhost:3000/api/approve-action \
  -H "Content-Type: application/json" \
  -d '{
    "actionId": "<uuid-from-202-response>",
    "userId": "user-42",
    "approved": true
  }'
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ANTHROPIC_API_KEY` | Anthropic API key | required |
| `ANTHROPIC_BASE_URL` | Optional custom API base URL | (Anthropic default) |
| `ANTHROPIC_MODEL` | Main agent model | `claude-sonnet-4-20250514` |
| `ANTHROPIC_MODERATION_MODEL` | Fast model for moderation | `claude-haiku-4-5-20251001` |
| `REDIS_URL` | Redis connection | `redis://localhost:6379` |
| `REDIS_ENABLED` | Use Redis for rate limits | `true` |
| `SAFETY_LEVEL` | `strict` \| `balanced` \| `permissive` | `strict` |
| `CONFIDENCE_THRESHOLD` | Min confidence for answers | `0.7` |
| `MAX_INPUT_CHARS` | Max user input length | `8000` |
| `RATE_LIMIT_MAX` | Requests per window per user | `30` |
| `DAILY_TOKEN_BUDGET_PER_USER` | Denial-of-wallet protection | `50000` |
| `ALLOWED_TOPICS` | Comma-separated topic allowlist | support,billing,usage |
| `LANGFUSE_ENABLED` | Enable Langfuse hooks | `false` |

## Project Structure

```
src/
├── api/              # Express routes
├── agents/           # Safe agent loop orchestration
├── config/           # Env, policy, Redis, feature flags
├── logging/          # Pino logger + audit store
├── middleware/       # Rate limit, tracing, validation, errors
├── moderation/       # Claude-based content moderation
├── prompts/          # Secure prompt templates
├── rag/              # Vector store, sanitization, citations
├── security/         # Injection, PII, I/O guardrails, policy engine
├── services/         # LLM, approval queue, Langfuse
├── tools/            # Registry, schemas, sandboxed execution
├── types/            # Shared TypeScript interfaces
└── utils/            # Retry, circuit breaker, cost tracking
```

## Security Features

### 1. Input Guardrails

- **Prompt injection**: Blocked phrases, regex patterns, heuristic scoring
- **PII**: Emails, phones, API keys, SSN, Aadhaar-like IDs redacted before LLM
- **Moderation**: Claude Haiku safety classifier with fail-closed in strict mode
- **Topics**: Allowlist enforcement (customer support, billing, product usage)
- **Rate limiting**: Per-user limits with optional Redis backend

### 2. Prompt Security

Retrieved documents are wrapped in `<<<UNTRUSTED_DOCS>>>` delimiters with explicit warnings. System rules are immutable and never merged with user/RAG content.

### 3. Tool-Calling Safety

- LLM **proposes** tools; backend **validates** (Zod) and **executes**
- Registry whitelist: `weather`, `search`, `calculator`, `send_email`, `delete_data`
- High-risk tools require human approval
- No arbitrary code execution

### 4. Output Guardrails

- Zod schema for all responses (`answer`, `confidence`, `citations`)
- Confidence threshold rejection
- Citation verification against retrieved chunks
- Output moderation pass

### 5. RAG Security

- Document sanitization before indexing
- Tenant isolation (`ownerId` filters)
- Untrusted documents excluded from retrieval
- Indirect injection markers stripped

### 6. Observability

- Structured Pino logging with trace IDs
- Audit log for all security events
- Optional Langfuse + OpenTelemetry hooks
- Token usage / cost tracking per user

## Threat Model

| Threat | Mitigation |
|--------|------------|
| Prompt injection | Detection + untrusted doc isolation |
| PII leakage | Redaction pipeline |
| Harmful content | Moderation (input + output) |
| Tool abuse | Schema validation + approval gates |
| RAG poisoning | Sanitization + trust metadata + citation verify |
| Cross-tenant data leak | `ownerId` filters on retrieval |
| Denial of wallet | Rate limits + token budgets |
| Hallucinated citations | Excerpt verification against chunks |

## Production Tradeoffs

| Choice | Tradeoff |
|--------|----------|
| In-memory vector store | Simple for demo; use Pinecone/pgvector in prod |
| Fail-closed moderation | Safer but may block when API is down |
| Human approval gates | Latency vs safety for destructive actions |
| Strict confidence threshold | Fewer wrong answers, more rejections |

## Scripts

```bash
npm run dev        # Development with hot reload
npm run build      # Compile TypeScript
npm start          # Run production build
npm run typecheck  # Type check only
```

## License

MIT — for educational and demonstration purposes.
