"""Admin endpoints — protected by admin API key."""
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from app.core.security import verify_admin_key
from app.core.config import settings
from app.database.db import get_db
from app.models.document import Document
from app.rag.ingestion import fetch_url_content, extract_text_from_file, compute_hash, validate_file
from app.rag.retriever import ingest_document, delete_document_chunks
from app.services.ollama_service import check_connection

router = APIRouter(tags=["Admin"], dependencies=[Depends(verify_admin_key)])

UPLOAD_DIR = settings.data_dir / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.get("/status")
async def admin_status(db: AsyncSession = Depends(get_db)):
    """Check AI connectivity and document stats."""
    connected, models, error = await check_connection()
    result = await db.execute(select(Document))
    all_docs = result.scalars().all()
    return {
        "ollama_connected": connected,
        "ollama_mode": settings.OLLAMA_MODE,
        "model": settings.OLLAMA_MODEL,
        "available_models": models,
        "ollama_error": error,
        "total_documents": len(all_docs),
        "indexed": sum(1 for d in all_docs if d.status == "indexed"),
        "pending": sum(1 for d in all_docs if d.status == "pending"),
        "failed": sum(1 for d in all_docs if d.status == "failed"),
    }


@router.post("/ingest-url", status_code=202)
async def ingest_url(
    url: str = Form(...),
    category: str = Form("general"),
    title: str = Form(None),
    db: AsyncSession = Depends(get_db),
):
    """Fetch a public URL and ingest it into the knowledge base."""
    result = await db.execute(select(Document).where(Document.source_url == url))
    existing = result.scalar_one_or_none()
    if existing:
        raise HTTPException(400, detail=f"URL already indexed with document ID {existing.id}.")

    doc = Document(
        title=title or url,
        source_url=url,
        category=category,
        status="processing",
    )
    db.add(doc)
    await db.flush()
    doc_id = doc.id
    await db.commit()

    try:
        fetched_title, content = await fetch_url_content(url)
        if not content.strip():
            raise ValueError("No text content extracted from the URL.")

        doc.title = title or fetched_title
        doc.content_hash = compute_hash(content)
        chunk_count = await ingest_document(
            document_id=doc_id,
            title=doc.title,
            content=content,
            source_url=url,
            category=category,
        )
        doc.chunk_count = chunk_count
        doc.status = "indexed"
        doc.error_message = None
        doc.last_verified_at = datetime.utcnow()

    except Exception as e:
        doc.status = "failed"
        doc.error_message = str(e)

    await db.commit()
    return {
        "document_id": doc_id,
        "status": doc.status,
        "chunk_count": doc.chunk_count,
        "title": doc.title,
        "error_message": doc.error_message,
    }


@router.post("/upload", status_code=202)
async def upload_document(
    file: UploadFile = File(...),
    category: str = Form("general"),
    db: AsyncSession = Depends(get_db),
):
    """Upload a file (PDF, DOCX, TXT, HTML) to the knowledge base."""
    content_bytes = await file.read()
    try:
        validate_file(file.filename or "upload", len(content_bytes), settings.MAX_UPLOAD_SIZE_MB)
    except ValueError as e:
        raise HTTPException(400, detail=str(e))

    safe_name = Path(file.filename or "upload").name.replace(" ", "_")
    file_path = UPLOAD_DIR / f"{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_{safe_name}"
    file_path.write_bytes(content_bytes)

    doc = Document(
        title=safe_name,
        file_path=str(file_path),
        category=category,
        status="processing",
    )
    db.add(doc)
    await db.flush()
    doc_id = doc.id
    await db.commit()

    try:
        fetched_title, content = extract_text_from_file(file_path, file.filename or "upload")
        if not content.strip():
            raise ValueError("No text content extracted from the file.")

        doc.title = fetched_title
        doc.content_hash = compute_hash(content)
        chunk_count = await ingest_document(
            document_id=doc_id,
            title=fetched_title,
            content=content,
            category=category,
        )
        doc.chunk_count = chunk_count
        doc.status = "indexed"
        doc.error_message = None
        doc.last_verified_at = datetime.utcnow()

    except Exception as e:
        doc.status = "failed"
        doc.error_message = str(e)

    await db.commit()
    return {
        "document_id": doc_id,
        "status": doc.status,
        "chunk_count": doc.chunk_count,
        "title": doc.title,
        "error_message": doc.error_message,
    }


@router.post("/documents/{document_id}/reindex", status_code=200)
async def reindex_document(document_id: int, db: AsyncSession = Depends(get_db)):
    """Re-fetch or re-extract and re-index an existing document."""
    result = await db.execute(select(Document).where(Document.id == document_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, detail="Document not found.")

    doc.status = "processing"
    doc.error_message = None
    await db.commit()

    try:
        if doc.source_url:
            fetched_title, content = await fetch_url_content(doc.source_url)
            doc.title = doc.title or fetched_title
        elif doc.file_path and Path(doc.file_path).exists():
            _, content = extract_text_from_file(Path(doc.file_path), Path(doc.file_path).name)
        else:
            raise ValueError("Document has neither a source URL nor a stored file to re-index.")

        if not content.strip():
            raise ValueError("No text content extracted during re-indexing.")

        doc.content_hash = compute_hash(content)
        doc.chunk_count = await ingest_document(
            document_id=doc.id,
            title=doc.title,
            content=content,
            source_url=doc.source_url,
            category=doc.category,
        )
        doc.version += 1
        doc.status = "indexed"
        doc.last_verified_at = datetime.utcnow()
    except Exception as e:
        doc.status = "failed"
        doc.error_message = str(e)

    await db.commit()
    return {
        "document_id": doc.id,
        "status": doc.status,
        "chunk_count": doc.chunk_count,
        "version": doc.version,
        "error_message": doc.error_message,
    }


@router.delete("/documents/{document_id}", status_code=200)
async def delete_document(document_id: int, db: AsyncSession = Depends(get_db)):
    """Remove a document and all its embeddings."""
    result = await db.execute(select(Document).where(Document.id == document_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, detail="Document not found.")

    await delete_document_chunks(document_id)

    if doc.file_path and Path(doc.file_path).exists():
        Path(doc.file_path).unlink()

    await db.execute(delete(Document).where(Document.id == document_id))
    await db.commit()
    return {"deleted": document_id}


@router.get("/documents")
async def list_all_documents(db: AsyncSession = Depends(get_db)):
    """List all documents including failed ones."""
    result = await db.execute(select(Document).order_by(Document.created_at.desc()))
    docs = result.scalars().all()
    return [
        {
            "id": d.id,
            "title": d.title,
            "source_url": d.source_url,
            "category": d.category,
            "chunk_count": d.chunk_count,
            "status": d.status,
            "error_message": d.error_message,
            "version": d.version,
            "created_at": d.created_at.isoformat() if d.created_at else None,
            "last_verified_at": d.last_verified_at.isoformat() if d.last_verified_at else None,
        }
        for d in docs
    ]
