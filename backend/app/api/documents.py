"""Public documents listing endpoint."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.db import get_db
from app.models.document import Document

router = APIRouter(tags=["Documents"])


@router.get("/documents")
async def list_documents(db: AsyncSession = Depends(get_db)):
    """List all indexed knowledge documents (public)."""
    result = await db.execute(
        select(Document).where(Document.status == "indexed").order_by(Document.created_at.desc())
    )
    docs = result.scalars().all()
    return [
        {
            "id": d.id,
            "title": d.title,
            "source_url": d.source_url,
            "category": d.category,
            "chunk_count": d.chunk_count,
            "created_at": d.created_at.isoformat() if d.created_at else None,
            "last_verified_at": d.last_verified_at.isoformat() if d.last_verified_at else None,
        }
        for d in docs
    ]
