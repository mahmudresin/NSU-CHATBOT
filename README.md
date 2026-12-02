# NSU AI — Your University Wingman 🎓

> A bilingual AI student assistant for North South University (NSU) students in Bangladesh.
> Ask questions in **বাংলা**, **English**, or **Banglish**.


## 🚀 Quick Start

### Prerequisites

| Tool | Required Version |
|------|-----------------|
| Python | 3.11+ |
| Node.js | 18+ |
| Ollama | Latest |

### 1. Clone & Setup

```bash
cd "C:\NSU CHATBOT\NSU-CHATBOT"
```

### 2. Backend Setup

```bash
cd backend

# Copy and configure environment
copy .env.example .env
# Edit .env — set OLLAMA_MODEL, OLLAMA_MODE, ADMIN_API_KEY

# Create virtual environment
python -m venv venv
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the backend
python run.py
```

Backend: **http://localhost:8000**  |  API docs: http://localhost:8000/api/docs

### 3. Frontend Setup

```bash
cd frontend
copy .env.local.example .env.local
npm install
npm run dev
```

### Recommended Models for Bangla Support

| Model | Bangla Quality | Pull Command |
|-------|----------------|-------------|
| `llama3` | Good | `ollama pull llama3` |
| `aya` | Excellent | `ollama pull aya` |
| `qwen2.5` | Very Good | `ollama pull qwen2.5` |
| `gemma2` | Good | `ollama pull gemma2` |

---

## 🧠 Features

| Feature | Description |
|---------|-------------|
| 🌐 Bilingual | English, বাংলা, Banglish, mixed |
| 🔍 RAG | NSU knowledge base with citations |
| 🎓 Study Mode | Patient AI tutor for CSE, Math, Networking |
| 📡 Streaming | Real-time response streaming |
| 🌙 Dark/Light | Elegant theme switching |
| 🔐 Admin | Protected knowledge management panel |
| 📱 Responsive | Desktop, tablet, mobile |

---

## 🗂️ Project Structure

```
NSU-CHATBOT/
├── frontend/               # Next.js 15, TypeScript, Tailwind
│   ├── app/                # Routes: /, /admin
│   ├── components/chat/    # ChatArea, MessageBubble, ChatInput, WelcomeScreen
│   ├── components/layout/  # AppShell, Sidebar, TopBar
│   ├── components/admin/   # AdminPanel
│   ├── lib/                # api.ts, store.ts (Zustand), utils.ts
│   └── types/              # Shared TypeScript types
│
├── backend/                # FastAPI, Python 3.11+
│   ├── app/api/            # health, chat, feedback, documents, admin
│   ├── app/core/           # config (pydantic-settings), security, logging
│   ├── app/services/       # ollama_service, language_service
│   ├── app/rag/            # ChromaDB retriever, ingestion pipeline
│   ├── app/models/         # SQLAlchemy (SQLite → PostgreSQL ready)
│   └── tests/              # pytest (API + language detection)
```

---

## 🔐 Security

- API keys never sent to browser — all Ollama calls go through the backend
- Admin API requires `X-Admin-Key` header
- Conversation history lives in browser localStorage only
- File uploads validated for type (PDF/DOCX/TXT/HTML) and size (max 20MB)
- Retrieved documents treated as untrusted reference data, not system instructions

---

## 🧪 Tests

```bash
cd backend && venv\Scripts\activate && pytest tests/ -v
```

---

## 🌐 Admin Panel

1. Go to (https://nsu-chatbot.vercel.app/chat)
2. Enter your `ADMIN_API_KEY`
3. Ingest NSU URLs or upload documents
4. Monitor AI connectivity and chunk counts

**Start with:**
- Ingest: `https://www.northsouth.edu/`
- Upload official NSU academic policy PDFs

---

## ⚡ One-Command Start (Windows)

```batch
# Terminal 1
cd "C:\NSU CHATBOT\NSU-CHATBOT\backend" && start.bat

# Terminal 2
cd "C:\NSU CHATBOT\NSU-CHATBOT\frontend" && start.bat
```

---

*MIT License — Independent student project*
