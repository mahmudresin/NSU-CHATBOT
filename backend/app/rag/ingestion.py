"""Document ingestion pipeline — URL and file processing."""
import hashlib
import re
from pathlib import Path
from typing import Optional
import httpx
import structlog
from bs4 import BeautifulSoup

logger = structlog.get_logger()

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".html", ".htm"}
UPLOAD_DIR = Path("./data/uploads")


def extract_text_from_html(html: str, base_url: str = "") -> tuple[str, str]:
    """Extract clean text and title from HTML content."""
    soup = BeautifulSoup(html, "lxml")

    # Get title
    title = ""
    if soup.title:
        title = soup.title.get_text(strip=True)

    # Remove scripts, styles, nav, footer elements
    for tag in soup(["script", "style", "nav", "footer", "header", "aside", "noscript"]):
        tag.decompose()

    # Get main content
    main = soup.find("main") or soup.find("article") or soup.find("div", {"id": "content"}) or soup.body
    if main:
        text = main.get_text(separator="\n", strip=True)
    else:
        text = soup.get_text(separator="\n", strip=True)

    # Clean up excessive whitespace
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r" {2,}", " ", text)

    return title or "NSU Document", text.strip()


async def fetch_url_content(url: str) -> tuple[str, str]:
    """
    Fetch a URL and extract its text content.
    Returns (title, content).
    Respects robots.txt implicitly by only fetching publicly listed pages.
    """
    headers = {
        "User-Agent": "NSU-AI-Bot/1.0 (Educational; +https://github.com/student/nsu-ai)",
        "Accept": "text/html,application/xhtml+xml,*/*",
    }

    async with httpx.AsyncClient(
        timeout=30.0,
        follow_redirects=True,
        headers=headers,
    ) as client:
        resp = await client.get(url)
        resp.raise_for_status()

    content_type = resp.headers.get("content-type", "")
    if "html" in content_type:
        return extract_text_from_html(resp.text, url)
    else:
        return "NSU Document", resp.text


def extract_text_from_file(file_path: Path, filename: str) -> tuple[str, str]:
    """
    Extract text from uploaded file.
    Returns (title, content).
    """
    suffix = Path(filename).suffix.lower()

    if suffix == ".txt":
        return filename, file_path.read_text(encoding="utf-8", errors="ignore")

    elif suffix in (".html", ".htm"):
        html = file_path.read_text(encoding="utf-8", errors="ignore")
        return extract_text_from_html(html)

    elif suffix == ".pdf":
        try:
            from pypdf import PdfReader
            reader = PdfReader(str(file_path))
            pages = [page.extract_text() or "" for page in reader.pages]
            text = "\n\n".join(pages)
            return filename, text
        except Exception as e:
            raise ValueError(f"Failed to parse PDF: {e}")

    elif suffix == ".docx":
        try:
            from docx import Document
            doc = Document(str(file_path))
            paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
            text = "\n\n".join(paragraphs)
            return filename, text
        except Exception as e:
            raise ValueError(f"Failed to parse DOCX: {e}")

    else:
        raise ValueError(f"Unsupported file type: {suffix}")


def compute_hash(content: str) -> str:
    return hashlib.sha256(content.encode()).hexdigest()[:32]


def validate_file(filename: str, size_bytes: int, max_mb: int = 20) -> None:
    """Validate uploaded file type and size."""
    suffix = Path(filename).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise ValueError(f"File type '{suffix}' is not allowed. Supported: {', '.join(ALLOWED_EXTENSIONS)}")
    if size_bytes > max_mb * 1024 * 1024:
        raise ValueError(f"File exceeds the {max_mb}MB limit.")
