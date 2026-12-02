"""LLM service — supports Local Ollama, Ollama Cloud, Groq, OpenRouter, Cerebras, and OpenAI-compatible APIs."""
import asyncio
import json
from typing import AsyncIterator, Optional
import httpx
import structlog

from app.core.config import settings

logger = structlog.get_logger()

REQUEST_TIMEOUT = 120.0
MAX_RATE_LIMIT_RETRIES = 2
MAX_RETRY_WAIT_SECONDS = 5.0
GROQ_FALLBACK_MODELS = (
    "openai/gpt-oss-20b",
    "llama-3.1-8b-instant",
    "llama-3.3-70b-versatile",
)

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


def _candidate_models(primary_model: str, mode: str) -> list[str]:
    """Return ordered candidate models: configured model first, plus Groq fallbacks for transient 429s."""
    candidates = [primary_model]
    if mode == "groq":
        for fallback in GROQ_FALLBACK_MODELS:
            if fallback != primary_model and fallback not in candidates:
                candidates.append(fallback)
    return candidates


def _retry_delay_seconds(attempt: int, retry_after_header: Optional[str] = None) -> float:
    """Compute bounded backoff wait in seconds from Retry-After header or attempt index."""
    if retry_after_header:
        try:
            parsed = float(retry_after_header.strip())
            if parsed > 0:
                return min(parsed, MAX_RETRY_WAIT_SECONDS)
        except ValueError:
            pass
    return min(1.5 * (2 ** attempt), MAX_RETRY_WAIT_SECONDS)


def _is_retryable_status(status_code: int) -> bool:
    return status_code in (429, 503)


def _build_chat_payload(messages: list[dict], model: str, stream: bool) -> dict:
    """Construct provider-appropriate chat request payload."""
    if settings.provider_mode == "groq":
        payload: dict = {
            "model": model,
            "messages": messages,
            "stream": stream,
            "temperature": 1,
            "max_completion_tokens": 2048,
            "top_p": 1,
        }
        if "gpt-oss" in model.lower():
            payload["reasoning_effort"] = "medium"
        return payload
    if settings.is_openai_compatible:
        return {
            "model": model,
            "messages": messages,
            "stream": stream,
            "temperature": 0.7,
            "max_tokens": 1024,
        }
    return {
        "model": model,
        "messages": messages,
        "stream": stream,
        "options": {
            "temperature": 0.7,
            "num_predict": 1024,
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


def _resolve_chat_config(model: Optional[str]) -> tuple[str, str, Optional[str]]:
    """Resolve provider mode and validate model + API key presence."""
    mode = settings.provider_mode
    resolved_model = (model or settings.OLLAMA_MODEL or "").strip()
    if not resolved_model:
        return mode, "", "OLLAMA_MODEL is not configured. Set OLLAMA_MODEL in backend/.env."

    if (mode == "cloud" or settings.is_openai_compatible) and not settings.effective_api_key:
        if mode in PROVIDER_KEY_HINTS:
            return mode, resolved_model, f"API key missing for {mode}. {PROVIDER_KEY_HINTS[mode]}"
        if mode not in {"openai", "openai_compatible"}:
            return mode, resolved_model, f"OLLAMA_API_KEY is missing for {mode} mode."

    return mode, resolved_model, None


async def stream_chat(
    messages: list[dict],
    model: Optional[str] = None,
) -> AsyncIterator[str]:
    """
    Streams a chat completion from the configured LLM provider.
    Automatically retries transient 429/503 rate-limit responses and falls back
    across fast Groq models when needed. Yields text delta strings, or '__ERROR__:...' on failure.
    """
    mode, primary_model, config_error = _resolve_chat_config(model)
    if config_error:
        yield f"__ERROR__:{config_error}"
        return

    is_openai = settings.is_openai_compatible
    candidates = _candidate_models(primary_model, mode)
    last_error = f"Provider error ({mode})"

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(REQUEST_TIMEOUT, connect=15.0)
        ) as client:
            for cand_idx, candidate_model in enumerate(candidates):
                max_attempts = (1 + MAX_RATE_LIMIT_RETRIES) if cand_idx == 0 else 1
                payload = _build_chat_payload(messages, candidate_model, stream=True)

                for attempt in range(max_attempts):
                    emitted_any = False
                    should_retry = False
                    retry_delay = 0.0

                    async with client.stream(
                        "POST",
                        settings.ollama_chat_url,
                        json=payload,
                        headers=settings.ollama_headers,
                    ) as response:
                        if response.status_code >= 400:
                            body = await response.aread()
                            detail = _extract_error_detail(response.status_code, body, candidate_model)
                            if cand_idx == 0:
                                last_error = detail

                            if _is_retryable_status(response.status_code):
                                if attempt + 1 < max_attempts:
                                    retry_delay = _retry_delay_seconds(
                                        attempt, response.headers.get("retry-after")
                                    )
                                    should_retry = True
                                    logger.warning(
                                        "llm_rate_limited_retrying",
                                        mode=mode,
                                        model=candidate_model,
                                        status=response.status_code,
                                        attempt=attempt + 1,
                                        delay=retry_delay,
                                    )
                                elif cand_idx + 1 < len(candidates):
                                    logger.warning(
                                        "llm_switching_fallback_model",
                                        mode=mode,
                                        failed_model=candidate_model,
                                        next_model=candidates[cand_idx + 1],
                                        status=response.status_code,
                                    )
                                    break
                                else:
                                    yield f"__ERROR__:{last_error}"
                                    return
                            elif cand_idx > 0 and response.status_code in (400, 404):
                                logger.warning(
                                    "llm_fallback_model_unavailable",
                                    mode=mode,
                                    model=candidate_model,
                                    status=response.status_code,
                                )
                                break
                            else:
                                yield f"__ERROR__:{detail}"
                                return
                        else:
                            stream_rate_limited = False
                            async for line in response.aiter_lines():
                                delta, err, done = _parse_stream_line(line, is_openai)
                                if err:
                                    if not emitted_any and "rate limit" in err.lower():
                                        if cand_idx == 0:
                                            last_error = err
                                        stream_rate_limited = True
                                        break
                                    yield f"__ERROR__:{err}"
                                    return
                                if delta:
                                    emitted_any = True
                                    yield delta
                                if done:
                                    break

                            if not stream_rate_limited:
                                return

                            if attempt + 1 < max_attempts:
                                retry_delay = _retry_delay_seconds(attempt)
                                should_retry = True
                            elif cand_idx + 1 < len(candidates):
                                break
                            else:
                                yield f"__ERROR__:{last_error}"
                                return

                    if should_retry and retry_delay > 0:
                        await asyncio.sleep(retry_delay)

        yield f"__ERROR__:{last_error}"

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
    """Non-streaming chat completion — collects and returns full response with rate-limit retry."""
    mode, primary_model, config_error = _resolve_chat_config(model)
    if config_error:
        raise ValueError(config_error)

    candidates = _candidate_models(primary_model, mode)
    last_error = f"Provider error ({mode})"

    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(REQUEST_TIMEOUT, connect=15.0)) as client:
            for cand_idx, candidate_model in enumerate(candidates):
                max_attempts = (1 + MAX_RATE_LIMIT_RETRIES) if cand_idx == 0 else 1
                payload = _build_chat_payload(messages, candidate_model, stream=False)

                for attempt in range(max_attempts):
                    resp = await client.post(
                        settings.ollama_chat_url,
                        json=payload,
                        headers=settings.ollama_headers,
                    )
                    if resp.status_code >= 400:
                        detail = _extract_error_detail(resp.status_code, resp.content, candidate_model)
                        if cand_idx == 0:
                            last_error = detail

                        if _is_retryable_status(resp.status_code):
                            if attempt + 1 < max_attempts:
                                await asyncio.sleep(
                                    _retry_delay_seconds(attempt, resp.headers.get("retry-after"))
                                )
                                continue
                            if cand_idx + 1 < len(candidates):
                                break
                            raise RuntimeError(last_error)

                        if cand_idx > 0 and resp.status_code in (400, 404):
                            break
                        raise RuntimeError(detail)

                    data = resp.json()
                    if settings.is_openai_compatible:
                        return data["choices"][0]["message"]["content"]
                    return data["message"]["content"]

        raise RuntimeError(last_error)
    except httpx.ConnectError:
        if mode == "local":
            raise RuntimeError("Cannot reach local Ollama. Start Ollama with `ollama serve` or check OLLAMA_BASE_URL.")
        raise RuntimeError(f"Cannot reach {mode} ({settings.effective_base_url}). Check your network connection.")
    except httpx.TimeoutException:
        raise RuntimeError("Request to AI provider timed out. Please try again.")
