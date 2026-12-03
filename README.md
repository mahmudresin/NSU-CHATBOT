# NSU AI: Your University Wingman

A bilingual AI assistant for students of North South University (NSU), Bangladesh. Students can ask questions in **বাংলা**, **English**, or **Banglish** (romanized Bangla).

**Live demo:** https://nsu-chatbot.vercel.app/chat

---

## Features

| Feature | Description |
|---------|-------------|
| Multilingual chat | English, বাংলা, Banglish, and mixed-language input |
| Retrieval-augmented generation (RAG) | Answers drawn from an NSU knowledge base, with citations |
| Study mode | AI tutoring for CSE, Mathematics, and Networking |
| Streaming | Responses are streamed as they are generated |
| Theming | Light and dark modes |
| Admin panel | Key-protected knowledge base management |
| Responsive UI | Desktop, tablet, and mobile layouts |

---

## Architecture

```
Browser (Next.js 15)
      |
      |  HTTP, streamed responses
      v
FastAPI backend (port 8000)
      |
      +-- app/services  ->  Ollama (LLM inference), language handling
      +-- app/rag       ->  ChromaDB (ingestion and retrieval)
      +-- app/models    ->  SQLite via SQLAlchemy
```

---

## Getting Started

### Prerequisites

| Tool | Version |
|------|---------|
| Python | 3.11 or later |
| Node.js | 18.18 or later (a supported LTS release is recommended) |
| Ollama | Latest |
| Git | Any recent version |

### 1. Clone the repository

```bash
git clone <repository-url> NSU-CHATBOT
cd NSU-CHATBOT
```

### 2. Pull a model

```bash
ollama pull <model-name>
```

See [Model Selection](#model-selection). Use the same name for `OLLAMA_MODEL` in the next step.

### 3. Set up the backend

Windows:

```bat
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

macOS / Linux:

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` and set:

| Variable | Purpose |
|----------|---------|
| `OLLAMA_MODEL` | Name of the model to use |
| `OLLAMA_MODE` | Ollama connection mode (see `.env.example`) |
| `ADMIN_API_KEY` | Secret for admin endpoints; use a long random value |

Start the server:

```bash
python run.py
```

- Backend: http://localhost:8000
- API documentation: http://localhost:8000/api/docs

### 4. Set up the frontend

Open a second terminal at the repository root.

Windows:

```bat
cd frontend
copy .env.local.example .env.local
npm install
npm run dev
```

macOS / Linux:

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Frontend: http://localhost:3000

### Windows start scripts

After the initial setup, run each service from Command Prompt, starting at the repository root:

```bat
:: Terminal 1
cd backend && start.bat
```

```bat
:: Terminal 2
cd frontend && start.bat
```

---

## Model Selection

| Model | Pull command | Bangla notes |
|-------|--------------|--------------|
| `qwen3` | `ollama pull qwen3` | Publisher lists Bengali among its supported languages |
| `qwen2.5` | `ollama pull qwen2.5` | Multilingual; verify Bangla quality before use |
| `gemma2` | `ollama pull gemma2` | Primarily English; verify Bangla quality before use |
| `llama3` | `ollama pull llama3` | Primarily English; Bangla is not officially supported |
| `aya` | `ollama pull aya` | Aya 23; Bengali is not among its 23 listed languages |

Publisher language support does not guarantee answer quality. Test any candidate with representative Bangla and Banglish questions.

---

## Project Structure

```
NSU-CHATBOT/
├── frontend/                  # Next.js 15, TypeScript, Tailwind CSS
│   ├── app/                   # Routes: /, /chat, /admin
│   ├── components/
│   │   ├── chat/              # ChatArea, MessageBubble, ChatInput, WelcomeScreen
│   │   ├── layout/            # AppShell, Sidebar, TopBar
│   │   └── admin/             # AdminPanel
│   ├── lib/                   # api.ts, store.ts (Zustand), utils.ts
│   └── types/                 # Shared TypeScript types
└── backend/                   # FastAPI, Python 3.11+
    ├── app/
    │   ├── api/               # health, chat, feedback, documents, admin
    │   ├── core/              # config (pydantic-settings), security, logging
    │   ├── services/          # ollama_service, language_service
    │   ├── rag/               # ChromaDB retriever, ingestion pipeline
    │   └── models/            # SQLAlchemy models (SQLite, PostgreSQL-ready)
    └── tests/                 # pytest: API and language detection
```

---

## Admin Panel

1. Open http://localhost:3000/admin (or `/admin` on your deployed frontend).
2. Enter your `ADMIN_API_KEY`.
3. Ingest NSU web pages by URL, or upload documents.
4. Check AI connectivity and knowledge base chunk counts.

Suggested initial sources:

- https://www.northsouth.edu/
- Official NSU academic policy PDFs

---

## Security

- The browser does not call Ollama directly; all model requests go through the backend.
- Backend secrets are kept server-side. Never commit `.env` or `.env.local`.
- Admin API requests require the `X-Admin-Key` header. Because the key is entered in the browser, serve deployed instances over HTTPS only.
- Conversation history is stored only in the browser's `localStorage`.
- Uploads are validated by type (PDF, DOCX, TXT, HTML) and size (20 MB maximum).
- Retrieved documents are treated as untrusted reference data, not as system instructions.

---

## Testing

With the backend virtual environment activated:

```bash
cd backend
pytest tests/ -v
```

---

## License

MIT License. This is an independent student project.