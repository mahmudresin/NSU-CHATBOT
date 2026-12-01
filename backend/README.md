---
title: NSU AI Wingman Backend
emoji: 🎓
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# NSU AI Wingman — Backend API

FastAPI + RAG backend for NSU AI Wingman, configured for Hugging Face Spaces (Docker, port `7860`).

Set these Space **Variables & Secrets** in Hugging Face Spaces **Settings**:
- **Secret:** `OLLAMA_API_KEY` (your free Groq / OpenRouter / Cerebras key)
- **Secret:** `ADMIN_API_KEY` (strong random admin secret)
- **Variable:** `OLLAMA_MODE=groq`
- **Variable:** `OLLAMA_MODEL=qwen/qwen3.8-27b`
- **Variable:** `CORS_ORIGINS=https://your-vercel-app.vercel.app,http://localhost:3000`
