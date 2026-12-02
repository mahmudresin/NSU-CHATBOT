"""Auto-seeder for scraped NSU public knowledge base on startup / cold start."""
import json
from datetime import datetime, timezone
from pathlib import Path
import structlog
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.document import Document
from app.rag.ingestion import compute_hash
from app.rag.retriever import EMBEDDINGS_FILE, METADATA_FILE, ingest_document

logger = structlog.get_logger()

SEED_FILE = Path(__file__).resolve().parent.parent / "data" / "nsu_seed.json"


async def ensure_knowledge_seeded(db: AsyncSession) -> int:
    """
    If the database or vector store is empty and app/data/nsu_seed.json exists,
    ingest all scraped NSU pages into SQLite + LangChain vector store.
    Returns number of documents seeded.
    """
    if not SEED_FILE.exists():
        return 0

    count_result = await db.execute(select(func.count()).select_from(Document))
    existing_count = int(count_result.scalar() or 0)
    vector_ready = EMBEDDINGS_FILE.exists() and METADATA_FILE.exists()

    if existing_count > 0 and vector_ready:
        return 0

    try:
        items = json.loads(SEED_FILE.read_text(encoding="utf-8"))
    except Exception as e:
        logger.warning("seed_file_read_failed", error=str(e))
        return 0

    seeded = 0
    for item in items:
        url = item.get("source_url")
        content = (item.get("content") or "").strip()
        if not url or not content:
            continue

        res = await db.execute(select(Document).where(Document.source_url == url))
        doc = res.scalar_one_or_none()
        if doc is None:
            doc = Document(
                title=item.get("title") or url,
                source_url=url,
                category=item.get("category") or "general",
                content_hash=compute_hash(content),
                status="pending",
            )
            db.add(doc)
            await db.flush()

        chunk_count = await ingest_document(
            document_id=doc.id,
            title=doc.title,
            content=content,
            source_url=url,
            category=doc.category,
        )
        doc.chunk_count = chunk_count
        doc.status = "indexed"
        doc.error_message = None
        doc.last_verified_at = datetime.now(timezone.utc).replace(tzinfo=None)
        seeded += 1

    await db.commit()
    logger.info("nsu_knowledge_seeded", documents=seeded)
    return seeded
