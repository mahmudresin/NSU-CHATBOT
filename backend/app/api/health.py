"""Health check endpoint."""
from fastapi import APIRouter
from app.schemas.schemas import HealthResponse
from app.services.ollama_service import check_connection
from app.core.config import settings

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Check API and Ollama connectivity."""
    connected, models, error = await check_connection()
    return HealthResponse(
        status="ok" if connected else "degraded",
        ollama_connected=connected,
        ollama_mode=settings.OLLAMA_MODE,
        model=settings.OLLAMA_MODEL,
        available_models=models,
        message=error,
    )
