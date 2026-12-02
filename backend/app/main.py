"""NSU AI — FastAPI Application"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import structlog

from app.core.config import settings
from app.database.db import init_db, AsyncSessionLocal
from app.rag.seeder import ensure_knowledge_seeded
from app.api import health, chat, feedback, documents, admin

logger = structlog.get_logger()

limiter = Limiter(key_func=get_remote_address)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown."""
    logger.info("nsu_ai_starting", mode=settings.OLLAMA_MODE, model=settings.OLLAMA_MODEL)
    await init_db()
    try:
        async with AsyncSessionLocal() as db:
            await ensure_knowledge_seeded(db)
    except Exception as e:
        logger.warning("startup_knowledge_seed_skipped", error=str(e))
    yield
    logger.info("nsu_ai_shutdown")


app = FastAPI(
    title="NSU AI — Wingman Backend",
    description="Bilingual AI student assistant for North South University",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$|^https://nsu-chatbot(-[a-z0-9-]+)?\.vercel\.app$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("unhandled_exception", error=str(exc), path=str(request.url))
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal error occurred. Please try again."},
    )


@app.get("/")
async def root():
    """Root probe endpoint for container platforms (e.g. Hugging Face Spaces)."""
    return {"status": "ok", "service": "NSU AI Wingman Backend"}


# Routers
app.include_router(health.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(feedback.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(admin.router, prefix="/api/admin")
