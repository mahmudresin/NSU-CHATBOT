"""
LangChain-powered RAG Vector Store & Hybrid Retriever.
Uses langchain_text_splitters + langchain_core.documents.Document + BaseRetriever,
backed by persistent numpy (.npy) + JSON metadata storage.
"""
import hashlib
import json
import re
from typing import Optional
import structlog

import numpy as np
from langchain_core.callbacks import CallbackManagerForRetrieverRun
from langchain_core.documents import Document as LCDocument
from langchain_core.retrievers import BaseRetriever
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.core.config import settings

logger = structlog.get_logger()

VECTOR_STORE_DIR = settings.data_dir / "vector_store"
EMBEDDINGS_FILE = VECTOR_STORE_DIR / "embeddings.npy"
METADATA_FILE = VECTOR_STORE_DIR / "metadata.json"

TOP_K = 4
MIN_RELEVANCE_BGE = 0.26
MIN_RELEVANCE_LIGHTWEIGHT = 0.24
LIGHTWEIGHT_DIM = 512

_TEXT_SPLITTER = RecursiveCharacterTextSplitter(
    chunk_size=1100,
    chunk_overlap=180,
    separators=["\n## ", "\n### ", "\n\n", "\n", ". ", " ", ""],
)

_STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "between", "by", "can",
    "compare", "define", "describe", "difference", "different", "discuss",
    "do", "does", "explain", "for", "from", "give", "her", "his", "how",
    "i", "in", "is", "it", "know", "list", "me", "meaning", "my", "need",
    "of", "on", "or", "please", "tell", "that", "the", "their", "this",
    "to", "versus", "vs", "want", "what", "when", "where", "which", "who",
    "why", "with", "your", "about", "nsu",
}

_FACULTY_QUERY_HINTS = {
    "teacher", "teachers", "faculty", "faculties", "professor", "lecturer",
    "chair", "chairman", "dean", "instructor", "dr", "prof", "sir", "madam",
    "ece", "cse", "eee", "seps", "sbe", "shls", "shss", "bba", "economics",
    "architecture", "cee", "pharmacy", "law", "english", "eml", "mps", "bbt",
}


# ---------------------------------------------------------------------------
# Embedding model (lazy loaded, with lightweight fallback)
# ---------------------------------------------------------------------------

_embedder = None
_use_lightweight: Optional[bool] = None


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
            logger.info("loading_embedding_model", model=model_name, mode=mode)
            if mode == "auto":
                _embedder = SentenceTransformer(model_name, local_files_only=True)
            else:
                _embedder = SentenceTransformer(model_name)
            _use_lightweight = False
        except Exception as e:
            if mode == "local":
                raise
            logger.info("using_lightweight_embeddings_fallback", reason=str(e))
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
# LangChain Document Splitting
# ---------------------------------------------------------------------------

def chunk_text(text: str, chunk_size: int = 1100, overlap: int = 180) -> list[str]:
    """Split text into structure-aware chunks using LangChain's RecursiveCharacterTextSplitter."""
    if not (text or "").strip():
        return []
    if chunk_size == 1100 and overlap == 180:
        return [c.strip() for c in _TEXT_SPLITTER.split_text(text) if c.strip()]
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=overlap,
        separators=["\n## ", "\n### ", "\n\n", "\n", ". ", " ", ""],
    )
    return [c.strip() for c in splitter.split_text(text) if c.strip()]


def build_langchain_documents(
    document_id: int,
    title: str,
    content: str,
    source_url: Optional[str] = None,
    category: str = "general",
    section: Optional[str] = None,
) -> list[LCDocument]:
    """Build LangChain Document objects with normalized metadata for indexing."""
    raw_doc = LCDocument(
        page_content=content,
        metadata={
            "document_id": document_id,
            "title": title,
            "source_url": source_url or "",
            "category": category,
            "section": section or "",
        },
    )
    split_docs = _TEXT_SPLITTER.split_documents([raw_doc])
    result: list[LCDocument] = []
    for i, doc in enumerate(split_docs):
        text = doc.page_content.strip()
        if not text:
            continue
        doc.metadata["chunk_index"] = i
        # Prefix title into embedded content for stronger document/department context
        doc.page_content = text
        result.append(doc)
    return result


# ---------------------------------------------------------------------------
# LangChain Hybrid Retriever
# ---------------------------------------------------------------------------

def _extract_query_terms(query: str) -> list[str]:
    words = re.findall(r"[\w\u0980-\u09FF]{2,}", (query or "").lower())
    filtered = [w for w in words if w not in _STOP_WORDS]
    return filtered or words


def _keyword_overlap_score(query: str, query_terms: list[str], meta: dict) -> float:
    if not query_terms:
        return 0.0
    haystack = f"{meta.get('title', '')} {meta.get('category', '')} {meta.get('text', '')}".lower()
    haystack_words = set(re.findall(r"[\w\u0980-\u09FF]{2,}", haystack))
    hits = sum(1 for t in query_terms if t in haystack_words)
    ratio = hits / len(query_terms)

    # Boost faculty directory chunks when query asks about teachers/departments and matches terms
    term_set = set(query_terms)
    if hits > 0 and meta.get("category") == "faculty" and (term_set & _FACULTY_QUERY_HINTS):
        ratio = min(1.0, ratio + 0.25)

    # Extra exact multi-word / teacher-initial boost (e.g. "mamun molla", "mla", "mtn")
    normalized_q = re.sub(r"\s+", " ", (query or "").lower()).strip()
    if len(normalized_q) >= 4 and normalized_q in haystack:
        ratio = min(1.0, ratio + 0.35)
    return ratio


class NSULangChainRetriever(BaseRetriever):
    """LangChain BaseRetriever combining dense/hashed vector similarity with keyword overlap."""

    k: int = TOP_K
    max_chunks_per_doc: int = 2

    def _get_relevant_documents(
        self,
        query: str,
        *,
        run_manager: CallbackManagerForRetrieverRun,
    ) -> list[LCDocument]:
        embeddings, metadata = _load_store()
        if embeddings is None or len(metadata) == 0:
            return []

        try:
            query_vec = embed_texts([query])[0]
            if embeddings.shape[1] != query_vec.shape[0]:
                logger.warning(
                    "embedding_dim_mismatch_reindex_needed",
                    stored_dim=embeddings.shape[1],
                    query_dim=query_vec.shape[0],
                )
                return []

            semantic_scores = embeddings @ query_vec
            query_terms = _extract_query_terms(query)
            using_lightweight = bool(_use_lightweight)
            sem_weight = 0.60 if using_lightweight else 0.78
            kw_weight = 1.0 - sem_weight
            min_score = MIN_RELEVANCE_LIGHTWEIGHT if using_lightweight else MIN_RELEVANCE_BGE

            scored_indices: list[tuple[int, float]] = []
            for idx in range(len(metadata)):
                sem = max(0.0, float(semantic_scores[idx]))
                kw = _keyword_overlap_score(query, query_terms, metadata[idx])
                if using_lightweight and query_terms and kw <= 0:
                    continue
                hybrid = sem_weight * sem + kw_weight * kw
                if hybrid >= min_score or kw >= 0.65:
                    scored_indices.append((idx, hybrid))

            scored_indices.sort(key=lambda item: item[1], reverse=True)

            docs: list[LCDocument] = []
            doc_counts: dict[int, int] = {}
            for idx, score in scored_indices:
                meta = metadata[idx]
                doc_id = meta["document_id"]
                if doc_counts.get(doc_id, 0) >= self.max_chunks_per_doc:
                    continue
                doc_counts[doc_id] = doc_counts.get(doc_id, 0) + 1
                docs.append(
                    LCDocument(
                        page_content=meta["text"],
                        metadata={
                            "document_id": doc_id,
                            "title": meta["title"],
                            "source_url": meta.get("source_url") or None,
                            "category": meta.get("category", "general"),
                            "section": meta.get("section") or None,
                            "score": round(score, 3),
                        },
                    )
                )
                if len(docs) >= self.k:
                    break
            return docs
        except Exception as e:
            logger.warning("rag_retrieval_failed", error=str(e))
            return []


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
    """Chunk content with LangChain, embed, and append to the vector store. Returns chunk count."""
    await delete_document_chunks(document_id)

    lc_docs = build_langchain_documents(
        document_id=document_id,
        title=title,
        content=content,
        source_url=source_url,
        category=category,
        section=section,
    )
    if not lc_docs:
        return 0

    texts_to_embed = [f"{title}\n{d.page_content}" for d in lc_docs]
    new_embeddings = embed_texts(texts_to_embed)

    new_meta = [
        {
            "document_id": d.metadata["document_id"],
            "title": d.metadata["title"],
            "source_url": d.metadata["source_url"],
            "category": d.metadata["category"],
            "section": d.metadata["section"],
            "chunk_index": d.metadata["chunk_index"],
            "text": d.page_content,
        }
        for d in lc_docs
    ]

    existing_emb, existing_meta = _load_store()

    if existing_emb is not None and len(existing_meta) > 0 and existing_emb.shape[1] == new_embeddings.shape[1]:
        combined_emb = np.vstack([existing_emb, new_embeddings])
        combined_meta = existing_meta + new_meta
    else:
        combined_emb = new_embeddings
        combined_meta = new_meta

    _save_store(combined_emb, combined_meta)
    logger.info("document_ingested", doc_id=document_id, chunks=len(lc_docs))
    return len(lc_docs)


async def retrieve_context(query: str, top_k: int = TOP_K) -> list[dict]:
    """Hybrid semantic + keyword search via LangChain NSULangChainRetriever."""
    retriever = NSULangChainRetriever(k=top_k)
    lc_docs = retriever.invoke(query)
    return [
        {
            "content": d.page_content,
            "title": d.metadata["title"],
            "source_url": d.metadata.get("source_url"),
            "category": d.metadata.get("category", "general"),
            "section": d.metadata.get("section"),
            "score": d.metadata.get("score", 0.0),
        }
        for d in lc_docs
    ]


async def delete_document_chunks(document_id: int) -> None:
    """Remove all chunks for a document from the vector store."""
    embeddings, metadata = _load_store()
    if embeddings is None or not metadata:
        return

    keep = [i for i, m in enumerate(metadata) if m["document_id"] != document_id]
    if len(keep) == len(metadata):
        return

    if keep:
        new_emb = embeddings[np.array(keep)]
        new_meta = [metadata[i] for i in keep]
    else:
        new_emb = np.zeros((0, embeddings.shape[1]), dtype=np.float32)
        new_meta = []

    _save_store(new_emb, new_meta)
    logger.info("document_chunks_deleted", doc_id=document_id)
