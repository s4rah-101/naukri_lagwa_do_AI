"""Turns an uploaded file into clean text + a heuristic structured profile."""
import re
from pathlib import Path

from app.services.docx_parser import extract_docx_text
from app.services.pdf_parser import extract_pdf_text
from app.services.skills import extract_skills

SUPPORTED = {".pdf", ".docx", ".txt"}

SECTION_ALIASES = {
    "summary": ["summary", "profile", "objective", "about me", "professional summary", "career objective"],
    "experience": ["experience", "work experience", "employment", "professional experience", "internships", "internship", "work history"],
    "education": ["education", "academic", "academics", "qualifications", "educational qualifications"],
    "projects": ["projects", "personal projects", "academic projects", "key projects"],
    "skills": ["skills", "technical skills", "tech stack", "core competencies", "technologies", "skills & tools"],
    "certifications": ["certifications", "certificates", "courses", "licenses"],
    "achievements": ["achievements", "awards", "accomplishments", "honors", "extracurricular", "positions of responsibility"],
}

INDIAN_CITIES = [
    "Bengaluru", "Bangalore", "Mumbai", "Pune", "Hyderabad", "Chennai", "Delhi", "New Delhi", "Gurgaon",
    "Gurugram", "Noida", "Kolkata", "Ahmedabad", "Jaipur", "Indore", "Chandigarh", "Kochi", "Lucknow",
    "Bhopal", "Nagpur", "Coimbatore", "Thiruvananthapuram", "Vadodara", "Surat", "Patna", "Bhubaneswar",
]
CITY_CANON = {"bangalore": "Bengaluru", "gurgaon": "Gurugram", "new delhi": "Delhi"}

EMAIL_RX = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE_RX = re.compile(r"(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b|\+?\d[\d\s().-]{8,}\d")
LINKEDIN_RX = re.compile(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[\w-]+", re.I)
GITHUB_RX = re.compile(r"(?:https?://)?(?:www\.)?github\.com/[\w-]+", re.I)
YEARS_RX = re.compile(r"(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)", re.I)
DATE_RANGE_RX = re.compile(
    r"((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*)?((?:19|20)\d{2})\s*(?:-|–|—|to)\s*"
    r"((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*)?((?:19|20)\d{2}|present|current|now|till date)",
    re.I,
)
DEGREE_RX = re.compile(
    r"\b(B\.?\s?Tech|B\.?E\b|M\.?\s?Tech|BCA|MCA|B\.?Sc|M\.?Sc|MBA|PGDM|B\.?Com|Ph\.?D|Diploma|BBA|M\.E\b|B\.S\.|M\.S\.|MS\s+in\b)",
    re.I,
)


class UnsupportedFile(ValueError):
    pass


def extract_text(filename: str, data: bytes) -> str:
    ext = Path(filename).suffix.lower()
    if ext not in SUPPORTED:
        raise UnsupportedFile(f"'{ext or filename}' isn't supported. Please upload a PDF, DOCX or TXT file.")
    if ext == ".pdf":
        text = extract_pdf_text(data)
    elif ext == ".docx":
        text = extract_docx_text(data)
    else:
        text = data.decode("utf-8", errors="ignore")
    return normalize(text)


def normalize(text: str) -> str:
    text = text.replace("\r", "\n").replace(" ", " ").replace("", "•").replace("●", "•")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n\s*\n\s*\n+", "\n\n", text)
    return text.strip()


def split_sections(text: str) -> dict[str, str]:
    """Find section headings (short lines matching known aliases) and slice the text."""
    lines = text.split("\n")
    marks: list[tuple[int, str]] = []
    for i, line in enumerate(lines):
        clean = re.sub(r"[^a-z& ]", "", line.lower()).strip()
        if not clean or len(clean) > 40:
            continue
        for section, aliases in SECTION_ALIASES.items():
            if clean in aliases and section not in [m[1] for m in marks]:
                marks.append((i, section))
                break
    sections = {}
    for idx, (start, name) in enumerate(marks):
        end = marks[idx + 1][0] if idx + 1 < len(marks) else len(lines)
        sections[name] = "\n".join(lines[start + 1 : end]).strip()
    if marks:
        sections["header"] = "\n".join(lines[: marks[0][0]]).strip()
    return sections


BULLET_MARKS = " •-*–▪◦●>\t"


def bullets(text: str) -> list[str]:
    """Achievement lines. If the section uses bullet markers, trust them; otherwise skip
    role/company/date header lines like 'SDE | Acme | Jun 2023 - Present'."""
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    marked = [l for l in lines if l[0] in BULLET_MARKS.strip()]
    pool = marked or [l for l in lines if " | " not in l and not DATE_RANGE_RX.search(l)]
    return [l.strip(BULLET_MARKS) for l in pool if len(l.split()) >= 5]


def estimate_years(text: str, experience_section: str) -> float:
    explicit = [float(m) for m in YEARS_RX.findall(text[:1500]) if float(m) < 40]
    if explicit:
        return max(explicit)
    total = 0.0
    from datetime import date

    for _, y1, _, y2 in DATE_RANGE_RX.findall(experience_section):
        start = int(y1)
        end = date.today().year if not y2[:1].isdigit() else int(y2)
        if 0 <= end - start <= 40:
            total += max(end - start, 0.5)
    return round(min(total, 40), 1)


def heuristic_profile(text: str) -> dict:
    sections = split_sections(text)
    header = sections.get("header") or text[:400]
    first_lines = [l.strip() for l in header.split("\n") if l.strip()]
    name = ""
    for line in first_lines[:4]:
        if not EMAIL_RX.search(line) and not re.search(r"\d", line) and 1 < len(line.split()) <= 4:
            name = line.title() if line.isupper() else line
            break

    location = ""
    low = text[:1500].lower()
    for city in INDIAN_CITIES:
        if re.search(r"\b" + city.lower() + r"\b", low):
            location = CITY_CANON.get(city.lower(), city)
            break

    def first(rx, src=text):
        m = rx.search(src)
        return m.group(0).strip() if m else ""

    exp_text = sections.get("experience", "")
    return {
        "name": name or "Candidate",
        "email": first(EMAIL_RX),
        "phone": first(PHONE_RX, text[:1500]),
        "location": location,
        "linkedin": first(LINKEDIN_RX),
        "github": first(GITHUB_RX),
        "years_experience": estimate_years(text, exp_text),
        "degrees": sorted({d.upper().replace(" ", "").replace(".", "") for d in DEGREE_RX.findall(text)}),
        "skills": extract_skills(text),
        "sections": sorted(k for k in sections if k != "header"),
        "experience_bullets": bullets(exp_text)[:12],
        "project_bullets": bullets(sections.get("projects", ""))[:12],
        "summary": sections.get("summary", "")[:600],
    }
