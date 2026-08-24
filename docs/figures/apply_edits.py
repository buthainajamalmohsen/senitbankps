"""
Applies the 118 before/after text edits (edits.json) to docs/SRS.docx,
preserving paragraph-level run formatting as much as possible.
Writes docs/SentiBank_Final_v2.1.docx (original left untouched) and a
report of which edits applied / failed to find a match.
"""
import json
import os
from docx import Document

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(HERE, "..")
SRC = os.path.join(DOCS, "SRS.docx")
OUT = os.path.join(DOCS, "SentiBank_Final_v2.1.docx")

with open(os.path.join(HERE, "edits.json"), encoding="utf-8") as f:
    edits = json.load(f)


def iter_paragraphs(doc):
    """Yield every paragraph object in the document body, including inside
    (nested) tables, in document order as much as python-docx allows."""
    for p in doc.paragraphs:
        yield p
    for t in doc.tables:
        yield from iter_table_paragraphs(t)
    # headers/footers, just in case
    for section in doc.sections:
        for hf in (section.header, section.footer, section.first_page_header,
                   section.first_page_footer, section.even_page_header,
                   section.even_page_footer):
            try:
                for p in hf.paragraphs:
                    yield p
                for t in hf.tables:
                    yield from iter_table_paragraphs(t)
            except Exception:
                pass


def iter_table_paragraphs(table):
    for row in table.rows:
        for cell in row.cells:
            for p in cell.paragraphs:
                yield p
            for nested in cell.tables:
                yield from iter_table_paragraphs(nested)


def replace_text_in_paragraph(paragraph, old_text, new_text):
    runs = paragraph.runs
    if not runs:
        return False
    full = "".join(r.text for r in runs)
    start = full.find(old_text)
    if start == -1:
        return False
    end = start + len(old_text)

    spans = []
    cum = 0
    for r in runs:
        spans.append((cum, cum + len(r.text)))
        cum += len(r.text)

    inserted = False
    for i, r in enumerate(runs):
        s, e = spans[i]
        if e <= start or s >= end:
            continue
        pre = r.text[: max(0, start - s)]
        post = r.text[max(0, end - s):] if e > end else ""
        if not inserted:
            r.text = pre + new_text + post
            inserted = True
        else:
            r.text = pre + post
    return True


doc = Document(SRC)
paragraphs = list(iter_paragraphs(doc))
print(f"Scanned {len(paragraphs)} paragraphs (body + tables + headers/footers).")

applied, not_found, multi = [], [], []

for e in edits:
    before, after, n = e["before"], e["after"], e["n"]
    matches = [p for p in paragraphs if before in p.text]
    if not matches:
        not_found.append(n)
        continue
    if len(matches) > 1:
        multi.append((n, len(matches)))
    count = 0
    for p in matches:
        if replace_text_in_paragraph(p, before, after):
            count += 1
    if count:
        applied.append(n)
    else:
        not_found.append(n)

doc.save(OUT)

print(f"\nApplied: {len(applied)}/118")
print(f"Not found (need manual edit): {not_found}")
print(f"Matched more than once (applied to all, double-check): {multi}")
print(f"\nSaved: {OUT}")
