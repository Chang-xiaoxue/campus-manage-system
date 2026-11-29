# -*- coding: utf-8 -*-
"""清理模板残留的未引用图片（按 rels 关系精确裁剪，并自检一致性）"""
import os
import re
import shutil
import zipfile
from xml.etree import ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.environ.get("REPORT_OUT") or os.path.join(
    ROOT, "docs", "校园数智化管理平台-课程设计报告.docx"
)
NS_REL = "http://schemas.openxmlformats.org/package/2006/relationships"


def owner_of(rels_name: str) -> str:
    d, base = rels_name.rsplit("/", 1)
    return d[: -len("_rels")] + base[: -len(".rels")]


z = zipfile.ZipFile(SRC)
names = set(z.namelist())
rels_files = [n for n in names if n.endswith(".rels")]

new_rels = {}
drop = set()

for rf in rels_files:
    owner = owner_of(rf)
    host = z.read(owner).decode("utf8", "ignore") if owner in names else ""
    used = set(re.findall(r'r:(?:embed|id|link)="(rId\d+)"', host))

    raw = z.read(rf).decode("utf8")
    root = ET.fromstring(raw)
    for rel in list(root):
        rid = rel.get("Id")
        tgt = rel.get("Target", "")
        typ = rel.get("Type", "")
        if typ.endswith("/image") and rid not in used:
            root.remove(rel)
            drop.add(os.path.normpath(os.path.join(os.path.dirname(rf).replace("_rels", ""), tgt)).replace("\\", "/"))
    ET.register_namespace("", NS_REL)
    new_rels[rf] = ET.tostring(root, encoding="UTF-8", xml_declaration=True)

# 只删真正没有关系指向的部件
referenced = set()
for rf in rels_files:
    root = ET.fromstring(new_rels.get(rf) or z.read(rf))
    for rel in root:
        tgt = rel.get("Target", "")
        if "media/" in tgt:
            referenced.add(os.path.normpath(os.path.join(os.path.dirname(rf).replace("_rels", ""), tgt)).replace("\\", "/"))

drop = {d for d in drop if d not in referenced and d in names}

tmp = SRC + ".tmp"
with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as out:
    for item in z.infolist():
        if item.filename in drop:
            continue
        data = new_rels.get(item.filename, None)
        if data is None:
            data = z.read(item.filename)
        out.writestr(item, data)

z.close()
before = os.path.getsize(SRC)
shutil.move(tmp, SRC)

# 自检：所有 media 引用都要有实体
zz = zipfile.ZipFile(SRC)
nn = set(zz.namelist())
bad = []
for rf in [n for n in nn if n.endswith(".rels")]:
    root = ET.fromstring(zz.read(rf))
    for rel in root:
        tgt = rel.get("Target", "")
        if "media/" in tgt:
            p = os.path.normpath(os.path.join(os.path.dirname(rf).replace("_rels", ""), tgt)).replace("\\", "/")
            if p not in nn:
                bad.append(p)
print(f"删除 {len(drop)} 个未引用图片，{before/1e6:.2f}MB -> {os.path.getsize(SRC)/1e6:.2f}MB")
print("自检：悬空媒体引用", len(bad), bad[:3])
