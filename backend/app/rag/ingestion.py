"""Document ingestion pipeline — URL and file processing with robots.txt & safety checks."""
import hashlib
import ipaddress
import re
import socket
from pathlib import Path
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser
import httpx
import structlog
from bs4 import BeautifulSoup

logger = structlog.get_logger()

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".html", ".htm"}
UPLOAD_DIR = Path("./data/uploads")
USER_AGENT = "NSU-AI-Bot/1.0"
RESTRICTED_HOSTS = {"rds.northsouth.edu", "rds2.northsouth.edu", "rds3.northsouth.edu", "portal.northsouth.edu"}


def validate_public_url(url: str) -> None:
    """Validate that a URL is public HTTP(S), not private/internal, and not a private student portal."""
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError("URL must start with http:// or https://.")

    hostname = (parsed.hostname or "").lower()
    if hostname in ("localhost", "127.0.0.1", "0.0.0.0", "::1"):
        raise ValueError("Localhost and internal URLs are not allowed.")

    if hostname in RESTRICTED_HOSTS or "login" in parsed.path.lower():
        raise ValueError("Private portals and login pages cannot be scraped.")

    try:
        ip = ipaddress.ip_address(socket.gethostbyname(hostname))
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            raise ValueError("Private network addresses are not allowed.")
    except socket.gaierror:
        pass


async def check_robots_txt(url: str) -> bool:
    """Check whether robots.txt allows fetching the given URL."""
    parsed = urlparse(url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    try:
        async with httpx.AsyncClient(timeout=8.0, follow_redirects=True) as client:
            resp = await client.get(robots_url, headers={"User-Agent": USER_AGENT})
            if resp.status_code != 200:
                return True
            rp = RobotFileParser()
            rp.parse(resp.text.splitlines())
            return rp.can_fetch(USER_AGENT, url)
    except Exception:
        return True


def sanitize_text(text: str) -> str:
    """Normalize whitespace and strip control characters from untrusted external text."""
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r" {2,}", " ", text)
    return text.strip()


def extract_text_from_html(html: str, base_url: str = "") -> tuple[str, str]:
    """Extract clean text and title from HTML content, preserving headings and structure."""
    soup = BeautifulSoup(html, "lxml")

    title = ""
    if soup.title:
        title = soup.title.get_text(strip=True)

    for tag in soup(["script", "style", "nav", "footer", "header", "aside", "noscript"]):
        tag.decompose()

    main = soup.find("main") or soup.find("article") or soup.find("div", {"id": "content"}) or soup.body
    target = main if main else soup

    for h in target.find_all(["h1", "h2", "h3", "h4"]):
        heading_text = h.get_text(strip=True)
        if heading_text:
            h.string = f"\n## {heading_text}\n"

    text = sanitize_text(target.get_text(separator="\n", strip=True))
    return title or "NSU Document", text


async def fetch_url_content(url: str) -> tuple[str, str]:
    """
    Validate, check robots.txt, fetch a public URL, and extract text content.
    Returns (title, content).
    """
    validate_public_url(url)
    allowed = await check_robots_txt(url)
    if not allowed:
        raise ValueError("Fetching this URL is disallowed by the site's robots.txt.")

    headers = {
        "User-Agent": f"{USER_AGENT} (Educational Student Assistant)",
        "Accept": "text/html,application/xhtml+xml,text/plain,*/*",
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
    return "NSU Document", sanitize_text(resp.text)


def extract_text_from_file(file_path: Path, filename: str) -> tuple[str, str]:
    """
    Extract text from uploaded file (PDF, DOCX, TXT, HTML).
    Returns (title, content).
    """
    suffix = Path(filename).suffix.lower()

    if suffix == ".txt":
        return filename, sanitize_text(file_path.read_text(encoding="utf-8", errors="ignore"))

    if suffix in (".html", ".htm"):
        html = file_path.read_text(encoding="utf-8", errors="ignore")
        return extract_text_from_html(html)

    if suffix == ".pdf":
        try:
            from pypdf import PdfReader
            reader = PdfReader(str(file_path))
            pages = [page.extract_text() or "" for page in reader.pages]
            return filename, sanitize_text("\n\n".join(pages))
        except Exception as e:
            raise ValueError(f"Failed to parse PDF: {e}")

    if suffix == ".docx":
        try:
            from docx import Document
            doc = Document(str(file_path))
            paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
            return filename, sanitize_text("\n\n".join(paragraphs))
        except Exception as e:
            raise ValueError(f"Failed to parse DOCX: {e}")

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
