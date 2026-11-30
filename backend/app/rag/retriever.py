"""RAG service — ChromaDB-based retrieval-augmented generation."""
import hashlib
import os
from pathlib import Path
from typing import Optional

import chromadb
from chromadb.config import Settings as ChromaSettings
import structlog

from app.core.config import settings

logger = structlog.get_logger()

CHROMA_PATH = Path("./data/chroma_db")
COLLECTION_NAME = "nsu_knowledge"
TOP_K = 5
MIN_RELEVANCE_SCORE = 0.3


def _get_client() -> chromadb.PersistentClient:
    CHROMA_PATH.mkdir(parents=True, exist_ok=True)
    return chromadb.PersistentClient(
        path=str(CHROMA_PATH),
        settings=ChromaSettings(anonymized_telemetry=False),
    )


def _get_collection():
    client = _get_client()
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )


def _get_embedder():
    """Lazy-load sentence transformer for multilingual embeddings."""
    from sentence_transformers import SentenceTransformer
    model_name = settings.EMBEDDING_MODEL
    logger.info("loading_embedding_model", model=model_name)
    return SentenceTransformer(model_name)


_embedder = None


def get_embedder():
    global _embedder
    if _embedder is None:
        _embedder = _get_embedder()
    return _embedder


def embed_texts(texts: list[str]) -> list[list[float]]:
    embedder = get_embedder()
    return embedder.encode(texts, normalize_embeddings=True).tolist()


def chunk_text(text: str, chunk_size: int = 512, overlap: int = 64) -> list[str]:
    """Split text into overlapping chunks by word boundaries."""
    words = text.split()
    chunks = []
    start = 0
    while start < len(words):
        end = min(start + chunk_size, len(words))
        chunk = " ".join(words[start:end])
        chunks.append(chunk)
        if end == len(words):
            break
        start += chunk_size - overlap
    return chunks


async def ingest_document(
    document_id: int,
    title: str,
    content: str,
    source_url: Optional[str] = None,
    category: str = "general",
    section: Optional[str] = None,
) -> int:
    """
    Chunk content, embed it, and store in ChromaDB.
    Returns the number of chunks stored.
    """
    collection = _get_collection()

    # Remove existing chunks for this document
    try:
        existing = collection.get(where={"document_id": document_id})
        if existing["ids"]:
            collection.delete(ids=existing["ids"])
    except Exception:
        pass

    chunks = chunk_text(content)
    if not chunks:
        return 0

    embeddings = embed_texts(chunks)

    ids = [f"doc_{document_id}_chunk_{i}" for i in range(len(chunks))]
    metadatas = [
        {
            "document_id": document_id,
            "title": title,
            "source_url": source_url or "",
            "category": category,
            "section": section or "",
            "chunk_index": i,
        }
        for i in range(len(chunks))
    ]

    collection.upsert(
        ids=ids,
        documents=chunks,
        embeddings=embeddings,
        metadatas=metadatas,
    )

    logger.info("document_ingested", doc_id=document_id, chunks=len(chunks))
    return len(chunks)


async def retrieve_context(query: str, top_k: int = TOP_K) -> list[dict]:
    """
    Retrieve relevant chunks for a query.
    Returns list of {content, title, source_url, category, score}.
    """
    try:
        collection = _get_collection()
        query_embedding = embed_texts([query])[0]

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            include=["documents", "metadatas", "distances"],
        )

        docs = []
        for doc, meta, dist in zip(
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0],
        ):
            # ChromaDB cosine distance: 0=identical, 2=opposite
            # Convert to similarity score
            score = 1 - (dist / 2)
            if score >= MIN_RELEVANCE_SCORE:
                docs.append({
                    "content": doc,
                    "title": meta.get("title", "NSU Document"),
                    "source_url": meta.get("source_url") or None,
                    "category": meta.get("category", "general"),
                    "section": meta.get("section") or None,
                    "score": round(score, 3),
                })

        # Sort by score descending
        docs.sort(key=lambda x: x["score"], reverse=True)
        return docs

    except Exception as e:
        logger.warning("rag_retrieval_failed", error=str(e))
        return []


async def delete_document_chunks(document_id: int) -> None:
    """Remove all chunks for a given document from ChromaDB."""
    collection = _get_collection()
    existing = collection.get(where={"document_id": document_id})
    if existing["ids"]:
        collection.delete(ids=existing["ids"])
    logger.info("document_chunks_deleted", doc_id=document_id)
