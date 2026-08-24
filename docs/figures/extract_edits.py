"""Parses the appendix (section 8) of سجل-التعديلات.md into a clean list of
before/after text edits, so they can be applied programmatically to SRS.docx.
Outputs edits.json next to this script.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
DOC = os.path.join(HERE, "..", "سجل-التعديلات.md")

with open(DOC, encoding="utf-8") as f:
    text = f.read()

# Appendix starts after the "ثامناً" heading
marker = "## ثامناً"
idx = text.index(marker)
appendix = text[idx:]

pattern = re.compile(
    r"\*\*(\d+)\.\*\*\n\n> — (.+?)\n\n> — (.+?)\n\n",
    re.MULTILINE,
)

edits = []
for m in pattern.finditer(appendix):
    n, before, after = m.group(1), m.group(2).strip(), m.group(3).strip()
    edits.append({"n": int(n), "before": before, "after": after})

print(f"Extracted {len(edits)} edits (expected 118).")
nums = [e["n"] for e in edits]
missing = [i for i in range(1, 119) if i not in nums]
if missing:
    print("MISSING item numbers:", missing)
dupes = [i for i in set(nums) if nums.count(i) > 1]
if dupes:
    print("DUPLICATE item numbers:", dupes)

with open(os.path.join(HERE, "edits.json"), "w", encoding="utf-8") as f:
    json.dump(edits, f, ensure_ascii=False, indent=2)
print("Wrote edits.json")
