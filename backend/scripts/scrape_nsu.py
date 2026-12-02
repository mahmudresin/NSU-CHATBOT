r"""
Scrape public North South University pages (including all faculty directories,
academic policies, admissions, tuition, and campus facilities) into
backend/app/data/nsu_seed.json.

Usage:
    .\venv\Scripts\python.exe scripts/scrape_nsu.py
"""
import asyncio
import json
import sys
from pathlib import Path
from urllib.parse import urljoin

import httpx
from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.rag.ingestion import extract_text_from_html, USER_AGENT  # noqa: E402

NSU_PUBLIC_PAGES = [
    # University Overview & Leadership
    ("https://www.northsouth.edu/", "general", "North South University Home"),
    ("https://www.northsouth.edu/about/nsu-facts.html", "general", "NSU Facts & Figures"),
    ("https://www.northsouth.edu/about/brief-history/", "general", "NSU Brief History"),
    ("https://www.northsouth.edu/about/vms.html", "general", "NSU Vision, Mission & Strategy"),
    ("https://www.northsouth.edu/about/accreditation.html", "general", "NSU Accreditation"),
    ("https://www.northsouth.edu/about/executive-leaders.html", "general", "NSU Executive Leaders"),

    # Academics, Schools & Policies
    ("https://www.northsouth.edu/academic/grading-policy.html", "policy", "NSU Grading Policy"),
    ("https://www.northsouth.edu/academic/student-records.html", "policy", "NSU Student Records & Transcripts"),
    ("https://www.northsouth.edu/registrars-office/", "policy", "NSU Registrar's Office"),
    ("https://www.northsouth.edu/ogs.html", "academic", "NSU Office of Graduate Studies"),
    ("https://www.northsouth.edu/academic/seps/", "academic", "School of Engineering & Physical Sciences (SEPS)"),
    ("https://www.northsouth.edu/academic/sbe/", "academic", "School of Business & Economics (SBE)"),
    ("https://www.northsouth.edu/academic/shls/", "academic", "School of Health & Life Sciences (SHLS)"),
    ("https://www.northsouth.edu/academic/shss/", "academic", "School of Humanities & Social Sciences (SHSS)"),

    # Admissions, Programs, Tuition & Financial Aid
    ("https://admissions.northsouth.edu/", "admissions", "NSU Admissions Home"),
    ("https://admissions.northsouth.edu/program", "admissions", "NSU Programs & Credit Requirements"),
    ("https://admissions.northsouth.edu/tuition", "fees", "NSU Tuition & Fee Structure"),
    ("https://admissions.northsouth.edu/undergraduate_requirement", "admissions", "NSU Undergraduate Admission Requirements"),
    ("https://admissions.northsouth.edu/graduate_requirement", "admissions", "NSU Graduate Admission Requirements"),
    ("https://admissions.northsouth.edu/faq", "faq", "NSU Admissions FAQ"),
    ("https://www.northsouth.edu/tuition-fees/", "fees", "NSU Tuition Fees Overview"),
    ("https://www.northsouth.edu/resources/fao.html", "fees", "NSU Financial Aid & Scholarships"),

    # Campus Life, Facilities & Directory
    ("https://www.northsouth.edu/nsu-facilities/", "facilities", "NSU Campus Facilities"),
    ("https://www.northsouth.edu/resources/nsu-student-clubs.html", "facilities", "NSU Student Clubs & Activities"),
    ("https://www.northsouth.edu/resources/nsu-directory.html", "general", "NSU Contact Directory"),
    ("https://www.northsouth.edu/osa/", "facilities", "NSU Office of Student Affairs (OSA)"),
    ("https://www.northsouth.edu/proctoroffice/", "policy", "NSU Proctor Office"),
    ("https://www.northsouth.edu/writingcenter/", "academic", "NSU Writing Center"),

    # Faculty / Teacher Directories (ECE paginated separately below to capture all pages)
    ("https://www.northsouth.edu/faculty-members/seps/architecture/", "faculty", "Department of Architecture Faculty"),
    ("https://www.northsouth.edu/faculty-members/seps/cee/", "faculty", "Civil & Environmental Engineering (CEE) Faculty"),
    ("https://www.northsouth.edu/faculty-members/seps/mathematics-physics/", "faculty", "Mathematics & Physics (MPS) Faculty"),
    ("https://www.northsouth.edu/faculty-members/sbe/acc-fin/", "faculty", "Accounting & Finance Faculty"),
    ("https://www.northsouth.edu/faculty-members/sbe/economics/", "faculty", "Economics Faculty"),
    ("https://www.northsouth.edu/faculty-members/sbe/marketing-ib/", "faculty", "Marketing & International Business Faculty"),
    ("https://www.northsouth.edu/faculty-members/sbe/mgt/", "faculty", "Management Faculty"),
    ("https://www.northsouth.edu/faculty-members/shls/bbt/", "faculty", "Biochemistry & Microbiology (BBT) Faculty"),
    ("https://www.northsouth.edu/faculty-members/shls/esm/", "faculty", "Environmental Science & Management (ESM) Faculty"),
    ("https://www.northsouth.edu/faculty-members/shls/mic/", "faculty", "Microbiology Faculty"),
    ("https://www.northsouth.edu/faculty-members/shls/pbh/", "faculty", "Public Health Faculty"),
    ("https://www.northsouth.edu/faculty-members/shls/pharmacy/", "faculty", "Pharmaceutical Sciences Faculty"),
    ("https://www.northsouth.edu/faculty-members/shss/eml/", "faculty", "English & Modern Languages (EML) Faculty"),
    ("https://www.northsouth.edu/faculty-members/shss/faculty-mcj/", "faculty", "Media, Communication & Journalism (MCJ) Faculty"),
    ("https://www.northsouth.edu/faculty-members/shss/history-philosophy/", "faculty", "History & Philosophy Faculty"),
    ("https://www.northsouth.edu/faculty-members/shss/law/", "faculty", "Department of Law Faculty"),
    ("https://www.northsouth.edu/faculty-members/shss/pss/", "faculty", "Political Science & Sociology (PSS) Faculty"),
]

ECE_FACULTY_BASE = "https://ece.northsouth.edu/people/type/faculty/"
OUT_FILE = Path(__file__).resolve().parent.parent / "app" / "data" / "nsu_seed.json"


async def fetch_html_with_retry(client: httpx.AsyncClient, url: str) -> str:
    for attempt in range(2):
        try:
            resp = await client.get(url, timeout=45.0)
            resp.raise_for_status()
            return resp.content.decode("utf-8", errors="replace")
        except Exception:
            if attempt == 1:
                raise
            await asyncio.sleep(1.5)
    return ""


async def scrape_ece_faculty(client: httpx.AsyncClient) -> dict | None:
    """Fetch all paginated pages of ECE (CSE & EEE) faculty and merge cleanly."""
    try:
        first_html = await fetch_html_with_retry(client, ECE_FACULTY_BASE)
    except Exception as e:
        print(f"[ERR] ECE page 1 -> {e}")
        return None

    soup = BeautifulSoup(first_html, "lxml")
    page_hrefs = sorted({
        urljoin(ECE_FACULTY_BASE, a["href"])
        for a in soup.select(".wp-pagenavi a, .pagination a, .nav-links a")
        if a.get("href")
    })
    all_urls = [ECE_FACULTY_BASE] + [u for u in page_hrefs if u != ECE_FACULTY_BASE]

    sections: list[str] = []
    for idx, page_url in enumerate(all_urls, start=1):
        try:
            html = first_html if idx == 1 else await fetch_html_with_retry(client, page_url)
            _, text = extract_text_from_html(html, page_url)
            # Trim trailing pagination numbers
            lines = [ln for ln in text.splitlines() if ln.strip() not in {"Pages", *[str(n) for n in range(1, 25)]}]
            sections.append(f"## ECE Faculty Directory (Page {idx})\n" + "\n".join(lines))
            print(f"[OK] ECE page {idx}/{len(all_urls)} ({len(lines)} lines)")
        except Exception as e:
            print(f"[ERR] ECE page {idx} ({page_url}) -> {e}")

    combined = "\n\n".join(sections).strip()
    return {
        "title": "ECE Faculty Members — Computer Science & Engineering (CSE) and EEE",
        "source_url": ECE_FACULTY_BASE,
        "category": "faculty",
        "content": combined,
    }


async def scrape_all() -> None:
    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(3)
    results: list[dict] = []

    headers = {
        "User-Agent": f"{USER_AGENT} (Educational Student Assistant)",
        "Accept": "text/html,application/xhtml+xml,text/plain,*/*",
    }

    async with httpx.AsyncClient(follow_redirects=True, headers=headers) as client:
        ece_doc = await scrape_ece_faculty(client)
        if ece_doc and len(ece_doc["content"]) >= 120:
            results.append(ece_doc)

        async def fetch_one(url: str, category: str, fallback_title: str):
            async with sem:
                try:
                    html = await fetch_html_with_retry(client, url)
                    title, content = extract_text_from_html(html, url)
                    clean = content.strip()
                    if len(clean) < 120:
                        print(f"[SKIP] {url} (too short: {len(clean)} chars)")
                        return
                    if len(clean) > 60000:
                        clean = clean[:60000]
                    chosen_title = fallback_title if ("404" in title or title == "NSU Document") else title
                    results.append({
                        "title": chosen_title,
                        "source_url": url,
                        "category": category,
                        "content": clean,
                    })
                    print(f"[OK] {category:10s} | {len(clean):6d} chars | {chosen_title}")
                except Exception as e:
                    print(f"[ERR] {url} -> {e}")

        await asyncio.gather(*(fetch_one(u, c, t) for u, c, t in NSU_PUBLIC_PAGES))

    order_map = {u: i for i, (u, _, _) in enumerate(NSU_PUBLIC_PAGES)}
    order_map[ECE_FACULTY_BASE] = 28
    results.sort(key=lambda item: order_map.get(item["source_url"], 999))

    OUT_FILE.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nSaved {len(results)} scraped NSU documents to {OUT_FILE}")


if __name__ == "__main__":
    asyncio.run(scrape_all())
