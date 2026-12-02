"""Backend API, security, RAG, and error handling tests."""
import pytest
from httpx import AsyncClient, ASGITransport
from unittest.mock import AsyncMock, patch


@pytest.fixture(scope="session")
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_health_endpoint_no_secrets_leaked():
    from app.main import app
    with patch("app.api.health.check_connection", new=AsyncMock(return_value=(True, ["gemma4:31b"], None))):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.get("/api/health")
    assert resp.status_code == 200
    body = resp.text
    data = resp.json()
    assert data["ollama_connected"] is True
    assert "api_key" not in body.lower()
    assert "bearer" not in body.lower()


@pytest.mark.anyio
async def test_admin_requires_auth():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r1 = await client.get("/api/admin/status")
        r2 = await client.get("/api/admin/documents")
        r3 = await client.post("/api/admin/ingest-url", data={"url": "https://www.northsouth.edu/"})
        r4 = await client.delete("/api/admin/documents/1")
    assert r1.status_code == 401
    assert r2.status_code == 401
    assert r3.status_code == 401
    assert r4.status_code == 401


@pytest.mark.anyio
async def test_admin_rejects_wrong_key():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/api/admin/status", headers={"X-Admin-Key": "wrong_key"})
    assert resp.status_code == 401


@pytest.mark.anyio
async def test_chat_validates_input():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/api/chat", json={"messages": []})
    assert resp.status_code == 422


@pytest.mark.anyio
async def test_chat_streaming_and_error_handling():
    from app.main import app

    async def fake_stream(*args, **kwargs):
        yield "Hello "
        yield "NSU!"

    with (
        patch("app.api.chat.retrieve_context", new=AsyncMock(return_value=[])),
        patch("app.api.chat.stream_chat", side_effect=fake_stream),
    ):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post(
                "/api/chat",
                json={"messages": [{"role": "user", "content": "Hi"}], "stream": True},
            )
    assert resp.status_code == 200
    assert "Hello " in resp.text
    assert "NSU!" in resp.text


@pytest.mark.anyio
async def test_feedback_validates_rating():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/feedback",
            json={"conversation_id": "test", "message_id": "test", "rating": "invalid"},
        )
    assert resp.status_code == 422


def test_url_validation_blocks_private_portals():
    from app.rag.ingestion import validate_public_url
    with pytest.raises(ValueError):
        validate_public_url("http://localhost:8000/admin")
    with pytest.raises(ValueError):
        validate_public_url("https://rds3.northsouth.edu/login")
    with pytest.raises(ValueError):
        validate_public_url("ftp://northsouth.edu/file")


def test_upload_validation_blocks_unsafe_files():
    from app.rag.ingestion import validate_file
    with pytest.raises(ValueError):
        validate_file("malware.exe", 100)
    with pytest.raises(ValueError):
        validate_file("huge.pdf", 25 * 1024 * 1024, max_mb=20)
    validate_file("policy.pdf", 1024, max_mb=20)


def test_openai_compatible_stream_line_parsing():
    from app.services.ollama_service import _parse_stream_line

    delta, err, done = _parse_stream_line('data: {"choices":[{"delta":{"content":"Hello "}}]}', is_openai=True)
    assert delta == "Hello "
    assert err is None
    assert done is False

    delta2, err2, done2 = _parse_stream_line("data: [DONE]", is_openai=True)
    assert delta2 is None
    assert err2 is None
    assert done2 is True


def test_ollama_stream_line_parsing():
    from app.services.ollama_service import _parse_stream_line

    delta, err, done = _parse_stream_line('{"message":{"content":"Hi"},"done":false}', is_openai=False)
    assert delta == "Hi"
    assert err is None
    assert done is False


def test_provider_urls_for_groq():
    from app.core.config import Settings

    s = Settings(OLLAMA_MODE="groq", OLLAMA_API_KEY="gsk_test", OLLAMA_MODEL="llama-3.3-70b-versatile")
    assert s.is_openai_compatible is True
    assert s.ollama_chat_url == "https://api.groq.com/openai/v1/chat/completions"
    assert s.ollama_tags_url == "https://api.groq.com/openai/v1/models"
    assert s.ollama_headers["Authorization"] == "Bearer gsk_test"


def test_lightweight_multilingual_embeddings():
    from app.rag.retriever import _embed_lightweight

    vecs = _embed_lightweight([
        "North South University attendance policy",
        "NSU attendance policy and grading",
        "নর্থ সাউথ ইউনিভার্সিটি ভর্তি তথ্য",
    ])
    assert vecs.shape == (3, 512)
    sim_related = float(vecs[0] @ vecs[1])
    sim_unrelated = float(vecs[0] @ vecs[2])
    assert sim_related > sim_unrelated


def test_vercel_tmp_paths(monkeypatch):
    from app.core.config import Settings

    monkeypatch.setenv("VERCEL", "1")
    s = Settings()
    assert s.is_vercel is True
    assert str(s.data_dir).replace("\\", "/") == "/tmp/nsu_ai_data"
    assert s.effective_database_url == "sqlite:////tmp/nsu_ai.db"


@pytest.mark.anyio
async def test_langchain_nsu_seed_and_teacher_retrieval(tmp_path, monkeypatch):
    from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
    from app.database.db import Base
    from app.rag import retriever
    from app.rag.seeder import ensure_knowledge_seeded

    monkeypatch.setattr(retriever, "VECTOR_STORE_DIR", tmp_path / "vec")
    monkeypatch.setattr(retriever, "EMBEDDINGS_FILE", tmp_path / "vec" / "embeddings.npy")
    monkeypatch.setattr(retriever, "METADATA_FILE", tmp_path / "vec" / "metadata.json")
    monkeypatch.setattr(retriever, "_use_lightweight", True)

    db_url = f"sqlite+aiosqlite:///{(tmp_path / 'test_seed.db').as_posix()}"
    engine = create_async_engine(db_url)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    Session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with Session() as db:
        seeded = await ensure_knowledge_seeded(db)
    await engine.dispose()

    assert seeded >= 40

    hits = await retriever.retrieve_context("Who is Dr. Mohammad Abdul Matin mtn ECE Chair?", top_k=4)
    assert len(hits) >= 1
    assert any("Matin" in h["content"] for h in hits)

    grading_hits = await retriever.retrieve_context("What is the NSU grading policy for A grade?", top_k=4)
    assert len(grading_hits) >= 1
    assert any("93" in h["content"] or "Grading" in h["title"] for h in grading_hits)

    # Unrelated general statistics/math queries must not pull in Proctor's Office
    unrelated_hits = await retriever.retrieve_context(
        "Explain the difference between Poisson & exponential distribution.",
        top_k=4,
    )
    assert unrelated_hits == []


@pytest.mark.anyio
async def test_stream_chat_retries_on_429_and_succeeds(monkeypatch):
    from app.core.config import settings
    from app.services import ollama_service

    monkeypatch.setattr(settings, "OLLAMA_MODE", "groq")
    monkeypatch.setattr(settings, "OLLAMA_MODEL", "openai/gpt-oss-20b")
    monkeypatch.setattr(settings, "OLLAMA_API_KEY", "test-key")

    sleep_calls: list[float] = []

    async def fake_sleep(delay: float) -> None:
        sleep_calls.append(delay)

    monkeypatch.setattr(ollama_service.asyncio, "sleep", fake_sleep)

    attempts = 0

    class _FakeStreamResp:
        def __init__(self, status_code: int, lines: list[str] | None = None):
            self.status_code = status_code
            self.headers = {"retry-after": "1"}
            self._lines = lines or []

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def aread(self) -> bytes:
            return b'{"error": {"message": "Rate limit reached"}}'

        async def aiter_lines(self):
            for line in self._lines:
                yield line

    class _FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        def stream(self, method, url, json=None, headers=None):
            nonlocal attempts
            attempts += 1
            if attempts <= 2:
                return _FakeStreamResp(429)
            return _FakeStreamResp(
                200,
                [
                    'data: {"choices": [{"delta": {"content": "Poisson models counts"}, "finish_reason": null}]}',
                    'data: {"choices": [{"delta": {}, "finish_reason": "stop"}]}',
                    "data: [DONE]",
                ],
            )

    monkeypatch.setattr(ollama_service.httpx, "AsyncClient", _FakeAsyncClient)

    chunks = []
    async for chunk in ollama_service.stream_chat([{"role": "user", "content": "Hi"}]):
        chunks.append(chunk)

    assert attempts == 3
    assert len(sleep_calls) == 2
    assert "".join(chunks) == "Poisson models counts"
    assert not any(c.startswith("__ERROR__:") for c in chunks)


def test_system_prompt_allows_general_academic_answers():
    from app.services.language_service import build_system_prompt

    prompt = build_system_prompt("en", study_mode=True, has_context=True)
    assert "general academic" in prompt.lower()
    assert "never invent nsu-specific" in prompt.lower()


def test_groq_payload_matches_gpt_oss_parameters(monkeypatch):
    from app.core.config import settings
    from app.services.ollama_service import _build_chat_payload

    monkeypatch.setattr(settings, "OLLAMA_MODE", "groq")
    msgs = [{"role": "user", "content": "Hello"}]

    oss_payload = _build_chat_payload(msgs, "openai/gpt-oss-120b", stream=True)
    assert oss_payload["model"] == "openai/gpt-oss-120b"
    assert oss_payload["temperature"] == 1
    assert oss_payload["max_completion_tokens"] == 2048
    assert oss_payload["top_p"] == 1
    assert oss_payload["reasoning_effort"] == "medium"
    assert oss_payload["stream"] is True

    llama_payload = _build_chat_payload(msgs, "llama-3.3-70b-versatile", stream=True)
    assert llama_payload["max_completion_tokens"] == 2048
    assert "reasoning_effort" not in llama_payload
