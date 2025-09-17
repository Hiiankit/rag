# RAG Backend (ESM)

## Setup

1. Create `.env` file with required variables:
```
PORT=5000
CORS_ORIGIN=http://localhost:3000
GEMINI_API_KEY=your_gemini_api_key_here
JINA_API_KEY=your_jina_api_key_here
REDIS_URL=redis://localhost:6379
```

2. Install dependencies:
```bash
npm install
```

3. Start Redis server (required for chat sessions)

## Run in dev

```bash
npm run dev
```

## Build and start

```bash
npm run build
npm start
```

## Endpoints

- GET `/health` → `{ status: 'ok', timestamp: '...' }`
- GET `/key-check` → Check API keys status
- POST `/chat` → Chat with RAG system
- POST `/ingest` → Ingest documents
- GET `/history/:sessionId` → Get chat history
- DELETE `/reset/:sessionId` → Clear session
