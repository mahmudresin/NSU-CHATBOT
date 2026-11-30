"""Ollama service — handles all communication with Ollama (local or cloud)."""
import json
import uuid
from typing import AsyncIterator, Optional
import httpx
import structlog

from app.core.config import settings

logger = structlog.get_logger()

REQUEST_TIMEOUT = 120.0


async def check_connection() -> tuple[bool, list[str], Optional[str]]:
    """
    Returns (connected, available_models, error_message).
    For cloud mode, we can't list models — we just verify the key is set.
    """
    if settings.OLLAMA_MODE == "cloud":
        if not settings.OLLAMA_API_KEY:
            return False, [], "OLLAMA_API_KEY is not configured for cloud mode."
        return True, [settings.OLLAMA_MODEL], None

    # Local mode — ping /api/tags
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(settings.ollama_tags_url)
            resp.raise_for_status()
            data = resp.json()
            models = [m["name"] for m in data.get("models", [])]
            return True, models, None
    except httpx.ConnectError:
        return False, [], (
            f"Cannot connect to Ollama at {settings.OLLAMA_BASE_URL}. "
            "Make sure Ollama is running (`ollama serve`)."
        )
    except Exception as e:
        return False, [], f"Ollama connection error: {str(e)}"


async def stream_chat(
    messages: list[dict],
    model: Optional[str] = None,
) -> AsyncIterator[str]:
    """
    Streams a chat completion from Ollama.
    Yields text delta strings.
    """
    model = model or settings.OLLAMA_MODEL
    payload = {
        "model": model,
        "messages": messages,
        "stream": True,
        "options": {
            "temperature": 0.7,
            "num_predict": 2048,
        },
    }

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(REQUEST_TIMEOUT, connect=15.0)
        ) as client:
            async with client.stream(
                "POST",
                settings.ollama_chat_url,
                json=payload,
                headers=settings.ollama_headers,
            ) as response:
                if response.status_code == 401:
                    yield "__ERROR__:Authentication failed. Check your OLLAMA_API_KEY."
                    return
                if response.status_code == 404:
                    yield f"__ERROR__:Model '{model}' not found. Run `ollama pull {model}` first."
                    return
                response.raise_for_status()

                async for line in response.aiter_lines():
                    if not line.strip():
                        continue
                    try:
                        data = json.loads(line)
                        delta = data.get("message", {}).get("content", "")
                        if delta:
                            yield delta
                        if data.get("done"):
                            break
                    except json.JSONDecodeError:
                        continue

    except httpx.ConnectError:
        yield (
            "__ERROR__:Cannot reach Ollama. "
            "Start Ollama with `ollama serve` or check OLLAMA_BASE_URL."
        )
    except httpx.TimeoutException:
        yield "__ERROR__:Request to Ollama timed out. The model may be overloaded."
    except Exception as e:
        logger.error("ollama_stream_error", error=str(e))
        yield f"__ERROR__:Unexpected error: {str(e)}"


async def complete_chat(
    messages: list[dict],
    model: Optional[str] = None,
) -> str:
    """Non-streaming chat completion — collects and returns full response."""
    model = model or settings.OLLAMA_MODEL
    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
    }

    async with httpx.AsyncClient(timeout=httpx.Timeout(REQUEST_TIMEOUT, connect=15.0)) as client:
        resp = await client.post(
            settings.ollama_chat_url,
            json=payload,
            headers=settings.ollama_headers,
        )
        resp.raise_for_status()
        return resp.json()["message"]["content"]
