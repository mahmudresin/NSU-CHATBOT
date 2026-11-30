"""Backend tests."""
import pytest
from httpx import AsyncClient, ASGITransport

@pytest.fixture(scope="session")
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_health_endpoint():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert "ollama_connected" in data
    assert "model" in data


@pytest.mark.anyio
async def test_admin_requires_auth():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/api/admin/status")
    assert resp.status_code == 401


@pytest.mark.anyio
async def test_chat_validates_input():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/api/chat", json={"messages": []})
    assert resp.status_code == 422  # Empty messages invalid


@pytest.mark.anyio
async def test_feedback_validates_rating():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/api/feedback", json={
            "conversation_id": "test",
            "message_id": "test",
            "rating": "invalid",
        })
    assert resp.status_code == 422
