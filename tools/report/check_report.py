# -*- coding: utf-8 -*-
"""报告自检：图表编号是否连续、正文引用是否都能对上、有没有孤立的图或表。

用法：python tools/report/check_report.py [docx 路径]
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
for _lib in (os.path.join(HERE, "pylibs"), os.path.join(ROOT, ".tmp", "pylibs")):
    if os.path.isdir(_lib):
        sys.path.insert(0, _lib)
        break

from docx import Document  # noqa: E402

PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    ROOT, "docs", "校园数智化管理平台-课程设计报告.docx"
)

CAP = re.compile(r"^(图|表)\s?(\d+)-(\d+)\s+\S")
REF = re.compile(r"(图|表)\s?(\d+)-(\d+)")

doc = Document(PATH)
paras = [p.text.strip() for p in doc.paragraphs]

caps, refs = {}, {}
order = []
for i, t in enumerate(paras):
    if not t:
        continue
    m = CAP.match(t)
    if m:
        key = (m.group(1), int(m.group(2)), int(m.group(3)))
        if key in caps:
            print(f"× 编号重复：{key[0]}{key[1]}-{key[2]}（第 {i} 段与第 {caps[key]} 段）")
        caps[key] = i
        order.append(key)
        continue
    for m in REF.finditer(t):
        key = (m.group(1), int(m.group(2)), int(m.group(3)))
        refs.setdefault(key, []).append(i)

print(f"文件：{os.path.basename(PATH)}")
print(f"题注 {len(caps)} 条（图 {sum(1 for k in caps if k[0]=='图')}，表 {sum(1 for k in caps if k[0]=='表')}）")

# 1) 每个章节内编号应从 1 连续
by_ch = {}
for k in order:
    by_ch.setdefault((k[0], k[1]), []).append(k[2])
for (kind, ch), nums in sorted(by_ch.items()):
    want = list(range(1, len(nums) + 1))
    if nums != want:
        print(f"× {kind}{ch}-* 编号不连续：实际 {nums}，应为 {want}")

# 2) 正文引用是否都有对应题注
missing = [(k, v) for k, v in refs.items() if k not in caps]
for k, v in sorted(missing):
    print(f"× 正文引用了 {k[0]}{k[1]}-{k[2]}，但没有这一条题注（出现在第 {v} 段）")

# 3) 题注是否都被正文引用
lonely = [k for k in caps if k not in refs]
for k in sorted(lonely):
    print(f"· {k[0]}{k[1]}-{k[2]} 有题注但正文未引用")

# 4) 引用出现的顺序是否在题注之前（先引后见，符合排版惯例）
bad_order = []
for k, idxs in refs.items():
    if k in caps and min(idxs) > caps[k]:
        bad_order.append(k)
for k in sorted(bad_order):
    print(f"· {k[0]}{k[1]}-{k[2]} 首次引用出现在题注之后（第 {min(refs[k])} 段 > {caps[k]} 段）")

ok = not (missing or len(caps) != len(order) or bad_order)
print("\n结论：" + ("图表编号与引用全部对得上" if not missing else "存在需要修正的引用"))
sys.exit(0 if not missing else 1)
