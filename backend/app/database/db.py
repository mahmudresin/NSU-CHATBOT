"""Database setup — SQLAlchemy with SQLite (migration-ready for PostgreSQL)."""
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


def _make_async_url(url: str) -> str:
    """Convert sync SQLite URL to async URL."""
    if url.startswith("sqlite:///"):
        return url.replace("sqlite:///", "sqlite+aiosqlite:///", 1)
    return url


engine = create_async_engine(
    _make_async_url(settings.effective_database_url),
    echo=False,
    future=True,
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


_db_initialized = False
_db_lock = asyncio.Lock()


async def init_db() -> None:
    """Create all tables on startup."""
    global _db_initialized
    async with _db_lock:
        if _db_initialized:
            return
        from app.models import document, feedback as fb  # noqa: F401
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        _db_initialized = True


async def get_db():
    """FastAPI dependency to yield a database session."""
    if not _db_initialized:
        await init_db()
    async with AsyncSessionLocal() as session:
        yield session
