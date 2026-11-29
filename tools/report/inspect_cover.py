"""查看封面段落里每个 run 的格式，便于原样改写"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
for _lib in (os.path.join(HERE, "pylibs"), os.path.join(ROOT, ".tmp", "pylibs")):
    if os.path.isdir(_lib):
        sys.path.insert(0, _lib)
        break
from docx import Document
from docx.shared import Pt

doc = Document(sys.argv[1])
for i, p in enumerate(doc.paragraphs[:12]):
    print(f"\n[{i}] style={p.style.name} align={p.alignment}")
    for j, r in enumerate(p.runs):
        f = r.font
        print(
            f"   run{j}: {r.text!r} font={f.name} size={f.size} bold={f.bold} underline={f.underline}"
        )
