import io
import logging

log = logging.getLogger(__name__)


def extract_pdf_text(data: bytes) -> str:
    """pdfplumber keeps reading order best for resumes; PyMuPDF is the fallback."""
    text = ""
    try:
        import pdfplumber

        with pdfplumber.open(io.BytesIO(data)) as pdf:
            text = "\n".join((page.extract_text() or "") for page in pdf.pages)
    except Exception as exc:  # malformed PDFs are common in the wild
        log.warning("pdfplumber failed: %s", exc)

    if len(text.strip()) < 50:
        try:
            import fitz

            with fitz.open(stream=data, filetype="pdf") as doc:
                text = "\n".join(page.get_text() for page in doc)
        except Exception as exc:
            log.warning("PyMuPDF failed: %s", exc)
    return text
