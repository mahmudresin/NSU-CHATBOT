"""LLM service — supports Local Ollama, Ollama Cloud, Groq, OpenRouter, Cerebras, and OpenAI-compatible APIs."""
import json
from typing import AsyncIterator, Optional
import httpx
import structlog

from app.core.config import settings

logger = structlog.get_logger()

REQUEST_TIMEOUT = 120.0

PROVIDER_KEY_HINTS = {
    "groq": "Get a free Groq API key (no credit card required) at https://console.groq.com/keys and set OLLAMA_API_KEY in backend/.env.",
    "openrouter": "Get a free OpenRouter API key at https://openrouter.ai/keys and set OLLAMA_API_KEY in backend/.env.",
    "cerebras": "Get a free Cerebras API key at https://cloud.cerebras.ai and set OLLAMA_API_KEY in backend/.env.",
    "cloud": "Set OLLAMA_API_KEY in backend/.env for Ollama Cloud.",
}


def _extract_error_detail(status_code: int, body_bytes: bytes, model: str) -> str:
    """Turn a provider HTTP error into a clear, actionable message without leaking secrets."""
    raw_text = body_bytes.decode("utf-8", errors="ignore").strip()
    server_msg = ""
    if raw_text:
        try:
            parsed = json.loads(raw_text)
            if isinstance(parsed, dict):
                err_obj = parsed.get("error")
                if isinstance(err_obj, dict):
                    server_msg = str(err_obj.get("message") or "").strip()
                else:
                    server_msg = str(err_obj or parsed.get("message") or "").strip()
        except json.JSONDecodeError:
            server_msg = raw_text[:200]

    mode = settings.provider_mode
    if status_code == 401:
        hint = PROVIDER_KEY_HINTS.get(mode, "Check OLLAMA_API_KEY in backend/.env.")
        return f"Authentication failed for '{mode}'. {hint}"
    if status_code == 402:
        detail = server_msg or "Usage credits required."
        return f"Provider billing/credit error (402): {detail}"
    if status_code == 404:
        if mode == "local":
            return f"Model '{model}' not found locally. Run `ollama pull {model}` first."
        return f"Model '{model}' was not found on '{mode}'. Update OLLAMA_MODEL in backend/.env to an available model."
    if status_code == 429:
        return f"Rate limit reached on '{mode}' free tier. Please wait a few seconds and try again."
    if server_msg:
        return f"LLM error ({status_code}): {server_msg}"
    return f"LLM provider returned HTTP {status_code}."


async def check_connection() -> tuple[bool, list[str], Optional[str]]:
    """
    Validate connectivity, authentication, and model availability.
    Returns (connected, available_models, error_message).
    """
    mode = settings.provider_mode
    configured_model = (settings.OLLAMA_MODEL or "").strip()

    if (mode == "cloud" or settings.is_openai_compatible) and not settings.effective_api_key:
        if mode in PROVIDER_KEY_HINTS:
            return False, [], f"API key not configured for {mode}. {PROVIDER_KEY_HINTS[mode]}"
        if mode != "openai" and mode != "openai_compatible":
            return False, [], f"OLLAMA_API_KEY is not configured for {mode} mode."

    headers = settings.ollama_headers

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(settings.ollama_tags_url, headers=headers)
            if resp.status_code == 401:
                hint = PROVIDER_KEY_HINTS.get(mode, "Check OLLAMA_API_KEY in backend/.env.")
                return False, [], f"Authentication failed for {mode}. {hint}"
            resp.raise_for_status()
            data = resp.json()

            if settings.is_openai_compatible:
                models = [m["id"] for m in data.get("data", []) if "id" in m]
            else:
                models = [m["name"] for m in data.get("models", []) if "name" in m]

            if not configured_model:
                hint = f" Available: {', '.join(models[:5])}." if models else ""
                return False, models, f"OLLAMA_MODEL is not configured in backend/.env.{hint}"

            if (
                models
                and mode != "openrouter"
                and configured_model not in models
                and f"{configured_model}:latest" not in models
            ):
                preview = ", ".join(models[:6])
                if mode == "local":
                    return False, models, (
                        f"Model '{configured_model}' is not installed locally. "
                        f"Run `ollama pull {configured_model}` or set OLLAMA_MODEL to one of: {preview}."
                    )
                return False, models, (
                    f"Configured model '{configured_model}' is not in {mode} catalog. "
                    f"Available models include: {preview}."
                )

            return True, models, None
    except httpx.ConnectError:
        if mode == "local":
            return False, [], f"Cannot connect to local Ollama at {settings.effective_base_url}. Make sure Ollama is running (`ollama serve`)."
        return False, [], f"Cannot connect to {mode} at {settings.effective_base_url}. Check your internet connection."
    except httpx.TimeoutException:
        return False, [], f"Timed out connecting to {mode} provider."
    except Exception as e:
        return False, [], f"Provider connection error ({mode}): {str(e)}"


def _build_chat_payload(messages: list[dict], model: str, stream: bool) -> dict:
    """Construct provider-appropriate chat request payload."""
    if settings.is_openai_compatible:
        return {
            "model": model,
            "messages": messages,
            "stream": stream,
            "temperature": 0.7,
            "max_tokens": 2048,
        }
    return {
        "model": model,
        "messages": messages,
        "stream": stream,
        "options": {
            "temperature": 0.7,
            "num_predict": 2048,
        },
    }


def _parse_stream_line(line: str, is_openai: bool) -> tuple[Optional[str], Optional[str], bool]:
    """
    Parse one streamed response line.
    Returns (delta_text, error_msg, is_done).
    """
    stripped = line.strip()
    if not stripped:
        return None, None, False

    if is_openai:
        if not stripped.startswith("data:"):
            return None, None, False
        payload_str = stripped[5:].strip()
        if payload_str == "[DONE]":
            return None, None, True
        try:
            data = json.loads(payload_str)
        except json.JSONDecodeError:
            return None, None, False
        if isinstance(data.get("error"), dict):
            return None, str(data["error"].get("message") or "Provider stream error"), False
        if data.get("error"):
            return None, str(data["error"]), False
        choices = data.get("choices") or []
        if choices:
            delta = choices[0].get("delta", {}).get("content", "")
            finish = choices[0].get("finish_reason")
            return delta or None, None, finish is not None
        return None, None, False

    try:
        data = json.loads(stripped)
    except json.JSONDecodeError:
        return None, None, False
    if data.get("error"):
        return None, str(data["error"]), False
    delta = data.get("message", {}).get("content", "")
    return delta or None, None, bool(data.get("done"))


async def stream_chat(
    messages: list[dict],
    model: Optional[str] = None,
) -> AsyncIterator[str]:
    """
    Streams a chat completion from the configured LLM provider.
    Yields text delta strings, or '__ERROR__:...' on failure.
    """
    mode = settings.provider_mode
    model = (model or settings.OLLAMA_MODEL or "").strip()
    if not model:
        yield "__ERROR__:OLLAMA_MODEL is not configured. Set OLLAMA_MODEL in backend/.env."
        return

    if (mode == "cloud" or settings.is_openai_compatible) and not settings.effective_api_key:
        if mode in PROVIDER_KEY_HINTS:
            yield f"__ERROR__:API key missing for {mode}. {PROVIDER_KEY_HINTS[mode]}"
            return
        if mode not in {"openai", "openai_compatible"}:
            yield f"__ERROR__:OLLAMA_API_KEY is missing for {mode} mode."
            return

    is_openai = settings.is_openai_compatible
    payload = _build_chat_payload(messages, model, stream=True)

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
                    delta, err, done = _parse_stream_line(line, is_openai)
                    if err:
                        yield f"__ERROR__:{err}"
                        return
                    if delta:
                        yield delta
                    if done:
                        break

    except httpx.ConnectError:
        if mode == "local":
            yield "__ERROR__:Cannot reach local Ollama. Start Ollama with `ollama serve` or check OLLAMA_BASE_URL."
        else:
            yield f"__ERROR__:Cannot reach {mode} ({settings.effective_base_url}). Check your network connection."
    except httpx.TimeoutException:
        yield "__ERROR__:Request to AI provider timed out. Please try again."
    except Exception as e:
        logger.error("llm_stream_error", mode=mode, error=str(e))
        yield f"__ERROR__:Unexpected error: {str(e)}"


async def complete_chat(
    messages: list[dict],
    model: Optional[str] = None,
) -> str:
    """Non-streaming chat completion — collects and returns full response."""
    mode = settings.provider_mode
    model = (model or settings.OLLAMA_MODEL or "").strip()
    if not model:
        raise ValueError("OLLAMA_MODEL is not configured.")

    if (mode == "cloud" or settings.is_openai_compatible) and not settings.effective_api_key:
        if mode in PROVIDER_KEY_HINTS:
            raise ValueError(f"API key missing for {mode}. {PROVIDER_KEY_HINTS[mode]}")

    payload = _build_chat_payload(messages, model, stream=False)

    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(REQUEST_TIMEOUT, connect=15.0)) as client:
            resp = await client.post(
                settings.ollama_chat_url,
                json=payload,
                headers=settings.ollama_headers,
            )
            if resp.status_code >= 400:
                raise RuntimeError(_extract_error_detail(resp.status_code, resp.content, model))
            data = resp.json()
            if settings.is_openai_compatible:
                return data["choices"][0]["message"]["content"]
            return data["message"]["content"]
    except httpx.ConnectError:
        if mode == "local":
            raise RuntimeError("Cannot reach local Ollama. Start Ollama with `ollama serve` or check OLLAMA_BASE_URL.")
        raise RuntimeError(f"Cannot reach {mode} ({settings.effective_base_url}). Check your network connection.")
    except httpx.TimeoutException:
        raise RuntimeError("Request to AI provider timed out. Please try again.")
