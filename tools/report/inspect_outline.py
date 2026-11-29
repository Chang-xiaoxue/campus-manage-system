"""读取 docx 的段落结构与样式（仅标准库，避免安装依赖）"""
import sys, zipfile, re
from xml.etree import ElementTree as ET

NS = {
    "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
}
W = NS["w"]

path = sys.argv[1]
z = zipfile.ZipFile(path)

# 样式表：id -> 名称
styles = {}
st = ET.fromstring(z.read("word/styles.xml"))
for s in st.findall(f"{{{W}}}style"):
    sid = s.get(f"{{{W}}}styleId")
    nm = s.find(f"{{{W}}}name")
    styles[sid] = nm.get(f"{{{W}}}val") if nm is not None else sid

body = ET.fromstring(z.read("word/document.xml"))
root = body.find(f"{{{W}}}body")

def para_text(p):
    out = []
    for t in p.iter():
        if t.tag == f"{{{W}}}t" and t.text:
            out.append(t.text)
        elif t.tag == f"{{{W}}}tab":
            out.append("\t")
        elif t.tag == f"{{{W}}}br":
            out.append("\n")
    return "".join(out)

def para_info(p):
    ppr = p.find(f"{{{W}}}pPr")
    style = None
    outline = None
    ind = None
    if ppr is not None:
        ps = ppr.find(f"{{{W}}}pStyle")
        if ps is not None:
            style = ps.get(f"{{{W}}}val")
        ol = ppr.find(f"{{{W}}}outlineLvl")
        if ol is not None:
            outline = ol.get(f"{{{W}}}val")
        indEl = ppr.find(f"{{{W}}}ind")
        if indEl is not None:
            ind = {k.split("}")[1]: v for k, v in indEl.attrib.items()}
    return style, outline, ind

i = 0
for child in root:
    tag = child.tag.split("}")[1]
    if tag == "p":
        style, outline, ind = para_info(child)
        txt = para_text(child).strip()
        if not txt and not style:
            continue
        name = styles.get(style, style) or "-"
        flag = ""
        if outline is not None:
            flag += f" outline={outline}"
        if ind:
            flag += f" ind={ind}"
        print(f"P{i:03d} [{name}]{flag} {txt[:120]}")
        i += 1
    elif tag == "tbl":
        rows = child.findall(f"{{{W}}}tr")
        cols = 0
        if rows:
            cols = len(rows[0].findall(f"{{{W}}}tc"))
        print(f"TBL 表格 {len(rows)} 行 × {cols} 列")
        for r in rows[:2]:
            cells = [para_text(c).strip().replace("\n", " ") for c in r.findall(f"{{{W}}}tc")]
            print("    | " + " | ".join(c[:28] for c in cells))
        i += 1

# 页面设置
sect = root.find(f"{{{W}}}sectPr")
if sect is not None:
    pg = sect.find(f"{{{W}}}pgMar")
    if pg is not None:
        print("页边距：", {k.split("}")[1]: v for k, v in pg.attrib.items()})
