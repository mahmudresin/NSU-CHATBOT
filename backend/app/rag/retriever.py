"""
RAG Vector Store — Lightweight numpy + JSON implementation.
Replaces ChromaDB to avoid onnxruntime cp315 compatibility issues.
Fully persistent: embeddings saved to disk as .npy + .json files.
"""
import json
import re
import hashlib
from pathlib import Path
from typing import Optional
import structlog

import numpy as np

from app.core.config import settings

logger = structlog.get_logger()

VECTOR_STORE_DIR = settings.data_dir / "vector_store"
EMBEDDINGS_FILE = VECTOR_STORE_DIR / "embeddings.npy"
METADATA_FILE = VECTOR_STORE_DIR / "metadata.json"

TOP_K = 5
MIN_RELEVANCE_SCORE = 0.30


# ---------------------------------------------------------------------------
# Embedding model (lazy loaded)
# ---------------------------------------------------------------------------

_embedder = None
_use_lightweight: Optional[bool] = None
LIGHTWEIGHT_DIM = 512


def _get_embedder():
    global _embedder, _use_lightweight
    mode = (settings.EMBEDDING_MODE or "auto").strip().lower()
    if mode == "lightweight":
        _use_lightweight = True
        return None
    if _use_lightweight is True:
        return None

    if _embedder is None:
        try:
            from sentence_transformers import SentenceTransformer
            model_name = settings.EMBEDDING_MODEL
            logger.info("loading_embedding_model", model=model_name)
            _embedder = SentenceTransformer(model_name)
            _use_lightweight = False
        except ImportError:
            if mode == "local":
                raise
            logger.info("sentence_transformers_unavailable_using_lightweight_embeddings")
            _use_lightweight = True
            return None
    return _embedder


def _embed_lightweight(texts: list[str], dim: int = LIGHTWEIGHT_DIM) -> np.ndarray:
    """
    Zero-dependency multilingual (Bangla + English + Banglish) hashed n-gram embedder.
    Fits well under Vercel's 500 MB function size and Render/Koyeb 512 MB RAM limits.
    """
    vecs = np.zeros((len(texts), dim), dtype=np.float32)
    for row_idx, text in enumerate(texts):
        normalized = re.sub(r"\s+", " ", (text or "").lower()).strip()
        if not normalized:
            continue
        words = re.findall(r"[\w\u0980-\u09FF]+", normalized)
        tokens: list[tuple[str, float]] = []
        for w in words:
            tokens.append((f"w:{w}", 1.5))
            if len(w) >= 3:
                for i in range(len(w) - 2):
                    tokens.append((f"c3:{w[i:i+3]}", 0.7))
            if len(w) >= 4:
                for i in range(len(w) - 3):
                    tokens.append((f"c4:{w[i:i+4]}", 0.9))

        for tok, weight in tokens:
            digest = hashlib.blake2b(tok.encode("utf-8"), digest_size=8).digest()
            idx = int.from_bytes(digest[:4], "little") % dim
            sign = 1.0 if (digest[4] & 1) == 0 else -1.0
            vecs[row_idx, idx] += sign * weight

        norm = float(np.linalg.norm(vecs[row_idx]))
        if norm > 0:
            vecs[row_idx] /= norm
    return vecs


def embed_texts(texts: list[str]) -> np.ndarray:
    """Return L2-normalized embeddings array of shape (N, dim)."""
    embedder = _get_embedder()
    if embedder is None:
        return _embed_lightweight(texts)
    vecs = embedder.encode(texts, normalize_embeddings=True, show_progress_bar=False)
    return np.array(vecs, dtype=np.float32)


# ---------------------------------------------------------------------------
# Persistent store helpers
# ---------------------------------------------------------------------------

def _load_store() -> tuple[Optional[np.ndarray], list[dict]]:
    """Load embeddings (N, dim) and metadata list from disk."""
    if EMBEDDINGS_FILE.exists() and METADATA_FILE.exists():
        try:
            embeddings = np.load(str(EMBEDDINGS_FILE))
            with open(METADATA_FILE, "r", encoding="utf-8") as f:
                metadata = json.load(f)
            return embeddings, metadata
        except Exception as e:
            logger.warning("vector_store_load_failed", error=str(e))
    return None, []


def _save_store(embeddings: np.ndarray, metadata: list[dict]) -> None:
    VECTOR_STORE_DIR.mkdir(parents=True, exist_ok=True)
    np.save(str(EMBEDDINGS_FILE), embeddings)
    with open(METADATA_FILE, "w", encoding="utf-8") as f:
        json.dump(metadata, f, ensure_ascii=False, indent=2)


# ---------------------------------------------------------------------------
# Text chunking
# ---------------------------------------------------------------------------

def chunk_text(text: str, chunk_size: int = 400, overlap: int = 60) -> list[str]:
    """Split text into overlapping word-boundary chunks."""
    words = text.split()
    chunks: list[str] = []
    start = 0
    while start < len(words):
        end = min(start + chunk_size, len(words))
        chunks.append(" ".join(words[start:end]))
        if end == len(words):
            break
        start += chunk_size - overlap
    return chunks


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

async def ingest_document(
    document_id: int,
    title: str,
    content: str,
    source_url: Optional[str] = None,
    category: str = "general",
    section: Optional[str] = None,
) -> int:
    """Chunk content, embed, and append to the vector store. Returns chunk count."""
    # Remove existing chunks for this document first
    await delete_document_chunks(document_id)

    chunks = chunk_text(content)
    if not chunks:
        return 0

    new_embeddings = embed_texts(chunks)  # (N, dim)

    new_meta = [
        {
            "document_id": document_id,
            "title": title,
            "source_url": source_url or "",
            "category": category,
            "section": section or "",
            "chunk_index": i,
            "text": chunk,
        }
        for i, chunk in enumerate(chunks)
    ]

    existing_emb, existing_meta = _load_store()

    if existing_emb is not None and len(existing_meta) > 0 and existing_emb.shape[1] == new_embeddings.shape[1]:
        combined_emb = np.vstack([existing_emb, new_embeddings])
        combined_meta = existing_meta + new_meta
    else:
        combined_emb = new_embeddings
        combined_meta = new_meta

    _save_store(combined_emb, combined_meta)
    logger.info("document_ingested", doc_id=document_id, chunks=len(chunks))
    return len(chunks)


async def retrieve_context(query: str, top_k: int = TOP_K) -> list[dict]:
    """Semantic search over the vector store. Returns ranked chunks."""
    embeddings, metadata = _load_store()
    if embeddings is None or len(metadata) == 0:
        return []

    try:
        query_vec = embed_texts([query])[0]  # (dim,)
        if embeddings.shape[1] != query_vec.shape[0]:
            logger.warning(
                "embedding_dim_mismatch_reindex_needed",
                stored_dim=embeddings.shape[1],
                query_dim=query_vec.shape[0],
            )
            return []

        # Cosine similarity (embeddings are already L2-normalized)
        scores = embeddings @ query_vec  # (N,)

        # Get top-k indices
        k = min(top_k, len(scores))
        top_indices = np.argpartition(scores, -k)[-k:]
        top_indices = top_indices[np.argsort(scores[top_indices])[::-1]]

        results = []
        seen_docs: set[int] = set()
        for idx in top_indices:
            score = float(scores[idx])
            if score < MIN_RELEVANCE_SCORE:
                continue
            meta = metadata[idx]
            doc_id = meta["document_id"]

            # Deduplicate by document (keep best chunk per doc)
            if doc_id in seen_docs:
                continue
            seen_docs.add(doc_id)

            results.append({
                "content": meta["text"],
                "title": meta["title"],
                "source_url": meta["source_url"] or None,
                "category": meta["category"],
                "section": meta["section"] or None,
                "score": round(score, 3),
            })

        return results

    except Exception as e:
        logger.warning("rag_retrieval_failed", error=str(e))
        return []


async def delete_document_chunks(document_id: int) -> None:
    """Remove all chunks for a document from the vector store."""
    embeddings, metadata = _load_store()
    if embeddings is None or not metadata:
        return

    keep = [i for i, m in enumerate(metadata) if m["document_id"] != document_id]
    if len(keep) == len(metadata):
        return  # nothing to delete

    if keep:
        new_emb = embeddings[np.array(keep)]
        new_meta = [metadata[i] for i in keep]
    else:
        new_emb = np.zeros((0, embeddings.shape[1]), dtype=np.float32)
        new_meta = []

    _save_store(new_emb, new_meta)
    logger.info("document_chunks_deleted", doc_id=document_id)
