"""Ollama service — handles all communication with Ollama (local or cloud)."""
import json
from typing import AsyncIterator, Optional
import httpx
import structlog

from app.core.config import settings

logger = structlog.get_logger()

REQUEST_TIMEOUT = 120.0


def _extract_error_detail(status_code: int, body_bytes: bytes, model: str) -> str:
    """Turn an Ollama HTTP error into a clear, actionable message without leaking secrets."""
    raw_text = body_bytes.decode("utf-8", errors="ignore").strip()
    server_msg = ""
    if raw_text:
        try:
            parsed = json.loads(raw_text)
            if isinstance(parsed, dict):
                server_msg = str(parsed.get("error") or parsed.get("message") or "").strip()
        except json.JSONDecodeError:
            server_msg = raw_text[:200]

    mode = settings.OLLAMA_MODE.lower()
    if status_code == 401:
        return "Ollama authentication failed. Check OLLAMA_API_KEY in backend/.env."
    if status_code == 402:
        detail = server_msg or "Usage credits required on Ollama Cloud."
        return f"Ollama Cloud billing/credit error (402): {detail}"
    if status_code == 404:
        if mode == "cloud":
            return (
                f"Model '{model}' was not found on Ollama Cloud. "
                "Update OLLAMA_MODEL in backend/.env to an available cloud model (e.g. gemma4:31b)."
            )
        return f"Model '{model}' not found locally. Run `ollama pull {model}` first."
    if status_code == 429:
        return "Rate limit reached on Ollama API. Please wait a moment and try again."
    if server_msg:
        return f"Ollama error ({status_code}): {server_msg}"
    return f"Ollama returned HTTP {status_code}."


async def check_connection() -> tuple[bool, list[str], Optional[str]]:
    """
    Validate connectivity, authentication, and model availability.
    Returns (connected, available_models, error_message).
    """
    mode = settings.OLLAMA_MODE.lower()
    configured_model = (settings.OLLAMA_MODEL or "").strip()

    if mode == "cloud" and not settings.OLLAMA_API_KEY:
        return False, [], "OLLAMA_API_KEY is not configured for cloud mode."

    headers = {}
    if mode == "cloud" and settings.OLLAMA_API_KEY:
        headers["Authorization"] = f"Bearer {settings.OLLAMA_API_KEY}"

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(settings.ollama_tags_url, headers=headers)
            if resp.status_code == 401:
                return False, [], "Ollama Cloud authentication failed. Check OLLAMA_API_KEY."
            resp.raise_for_status()
            data = resp.json()
            models = [m["name"] for m in data.get("models", []) if "name" in m]

            if not configured_model:
                hint = f" Available: {', '.join(models[:5])}." if models else ""
                return False, models, f"OLLAMA_MODEL is not configured in backend/.env.{hint}"

            if models and configured_model not in models and f"{configured_model}:latest" not in models:
                preview = ", ".join(models[:6])
                if mode == "cloud":
                    return False, models, (
                        f"Configured model '{configured_model}' is not in Ollama Cloud catalog. "
                        f"Available models include: {preview}."
                    )
                return False, models, (
                    f"Model '{configured_model}' is not installed locally. "
                    f"Run `ollama pull {configured_model}` or set OLLAMA_MODEL to one of: {preview}."
                )

            return True, models, None
    except httpx.ConnectError:
        target = "https://ollama.com" if mode == "cloud" else settings.OLLAMA_BASE_URL
        hint = "Check your internet connection." if mode == "cloud" else "Make sure Ollama is running (`ollama serve`)."
        return False, [], f"Cannot connect to Ollama at {target}. {hint}"
    except httpx.TimeoutException:
        return False, [], f"Timed out connecting to Ollama ({mode} mode)."
    except Exception as e:
        return False, [], f"Ollama connection error: {str(e)}"


async def stream_chat(
    messages: list[dict],
    model: Optional[str] = None,
) -> AsyncIterator[str]:
    """
    Streams a chat completion from Ollama.
    Yields text delta strings, or '__ERROR__:...' on failure.
    """
    model = (model or settings.OLLAMA_MODEL or "").strip()
    if not model:
        yield "__ERROR__:OLLAMA_MODEL is not configured. Set OLLAMA_MODEL in backend/.env."
        return

    if settings.OLLAMA_MODE.lower() == "cloud" and not settings.OLLAMA_API_KEY:
        yield "__ERROR__:OLLAMA_API_KEY is missing for cloud mode."
        return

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
                if response.status_code >= 400:
                    body = await response.aread()
                    yield f"__ERROR__:{_extract_error_detail(response.status_code, body, model)}"
                    return

                async for line in response.aiter_lines():
                    if not line.strip():
                        continue
                    try:
                        data = json.loads(line)
                        if data.get("error"):
                            yield f"__ERROR__:{data['error']}"
                            return
                        delta = data.get("message", {}).get("content", "")
                        if delta:
                            yield delta
                        if data.get("done"):
                            break
                    except json.JSONDecodeError:
                        continue

    except httpx.ConnectError:
        if settings.OLLAMA_MODE.lower() == "cloud":
            yield "__ERROR__:Cannot reach Ollama Cloud (https://ollama.com). Check your network connection."
        else:
            yield (
                "__ERROR__:Cannot reach local Ollama. "
                "Start Ollama with `ollama serve` or check OLLAMA_BASE_URL."
            )
    except httpx.TimeoutException:
        yield "__ERROR__:Request to Ollama timed out. Please try again."
    except Exception as e:
        logger.error("ollama_stream_error", error=str(e))
        yield f"__ERROR__:Unexpected error: {str(e)}"


async def complete_chat(
    messages: list[dict],
    model: Optional[str] = None,
) -> str:
    """Non-streaming chat completion — collects and returns full response."""
    model = (model or settings.OLLAMA_MODEL or "").strip()
    if not model:
        raise ValueError("OLLAMA_MODEL is not configured.")

    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
    }

    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(REQUEST_TIMEOUT, connect=15.0)) as client:
            resp = await client.post(
                settings.ollama_chat_url,
                json=payload,
                headers=settings.ollama_headers,
            )
            if resp.status_code >= 400:
                raise RuntimeError(_extract_error_detail(resp.status_code, resp.content, model))
            return resp.json()["message"]["content"]
    except httpx.ConnectError:
        if settings.OLLAMA_MODE.lower() == "cloud":
            raise RuntimeError("Cannot reach Ollama Cloud (https://ollama.com). Check your network connection.")
        raise RuntimeError("Cannot reach local Ollama. Start Ollama with `ollama serve` or check OLLAMA_BASE_URL.")
    except httpx.TimeoutException:
        raise RuntimeError("Request to Ollama timed out. Please try again.")
