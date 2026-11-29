"""检查模板的默认字体、标题样式与编号设置"""
import sys, zipfile
from xml.etree import ElementTree as ET

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
path = sys.argv[1]
z = zipfile.ZipFile(path)
st = ET.fromstring(z.read("word/styles.xml"))

def attrs(el, tag):
    e = el.find(f"{{{W}}}{tag}")
    return None if e is None else {k.split('}')[1]: v for k, v in e.attrib.items()}

dd = st.find(f"{{{W}}}docDefaults")
if dd is not None:
    rpr = dd.find(f"{{{W}}}rPrDefault/{{{W}}}rPr")
    if rpr is not None:
        rf = rpr.find(f"{{{W}}}rFonts")
        sz = rpr.find(f"{{{W}}}sz")
        print("默认西文字体:", {k.split('}')[1]: v for k, v in rf.attrib.items()} if rf is not None else None)
        print("默认字号(半磅):", sz.get(f"{{{W}}}val") if sz is not None else None)
    ppr = dd.find(f"{{{W}}}pPrDefault/{{{W}}}pPr")
    if ppr is not None:
        print("默认段落:", ET.tostring(ppr, encoding="unicode")[:400])

print("\n--- 关键样式 ---")
for s in st.findall(f"{{{W}}}style"):
    sid = s.get(f"{{{W}}}styleId")
    nm = s.find(f"{{{W}}}name")
    name = nm.get(f"{{{W}}}val") if nm is not None else sid
    if name in ("heading 1", "标题2", "heading 2", "Normal", "Caption", "标题", "正文"):
        print(f"\n[{sid}] {name}")
        ppr = s.find(f"{{{W}}}pPr")
        if ppr is not None:
            print("  pPr:", ET.tostring(ppr, encoding="unicode")[:500])
        rpr = s.find(f"{{{W}}}rPr")
        if rpr is not None:
            print("  rPr:", ET.tostring(rpr, encoding="unicode")[:400])

print("\n--- 编号定义 ---")
try:
    num = ET.fromstring(z.read("word/numbering.xml"))
    print("numbering.xml 存在，抽象编号数：", len(num.findall(f"{{{W}}}abstractNum")))
except KeyError:
    print("无 numbering.xml")
