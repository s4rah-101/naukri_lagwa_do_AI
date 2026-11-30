import io

from docx import Document


def extract_docx_text(data: bytes) -> str:
    doc = Document(io.BytesIO(data))
    lines = [p.text for p in doc.paragraphs]
    # many resume templates put whole sections inside tables
    for table in doc.tables:
        for row in table.rows:
            seen = []
            for cell in row.cells:
                if cell.text not in seen:
                    seen.append(cell.text)
            lines.append(" | ".join(seen))
    return "\n".join(lines)
