import copy
import os
import re
import sys

# ── 路径与依赖 ──────────────────────────────────────────────
# 路径统一由 paths.py 提供（唯一真源），本文件不再自己拼 docs/xxx.docx，
# 避免"改名时漏改一处、脚本静默处理另一份文件"。
from paths import FIGS, HERE, OUT, ROOT  # noqa: E402

# python-docx 优先用仓库内的 pylibs（pip --target 装进来的，不污染系统盘）
for _lib in (os.path.join(HERE, "pylibs"), os.path.join(ROOT, ".tmp", "pylibs")):
    if os.path.isdir(_lib):
        sys.path.insert(0, _lib)
        break

try:
    from docx import Document
    from docx.enum.table import WD_TABLE_ALIGNMENT
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Cm, Pt, RGBColor
except ImportError:
    raise SystemExit(
        "缺少 python-docx。先安装（装到本目录，不写系统 Python 目录）：\n"
        "    python -m pip install --target tools/report/pylibs -r tools/report/requirements.txt"
    )

# ── 模板 ────────────────────────────────────────────────────
# 生成时沿用一份"自带学院样式"的 docx：封面分节、heading 1 / 标题2 的自动编号、
# 页眉都在它身上。按优先级找三处：
#   1. 环境变量 REPORT_TEMPLATE 指定的文件
#   2. 本机保留的学院模板原件
#   3. 仓库里已生成的报告自身（样式与编号都还在，可以自举）
_ORIGINAL_TPL = (
    "D:/wechat/xwechat_files/wxid_27n3svaqybhs22_248d/msg/file/2026-11/"
    "22_罗湘菲_课设报告-基于MQTT协议和STM32的智慧果园管理系统.docx"
)

TPL = None
for _cand in (os.environ.get("REPORT_TEMPLATE"), _ORIGINAL_TPL, OUT):
    if _cand and os.path.isfile(_cand):
        TPL = _cand
        break
if TPL is None:
    raise SystemExit(
        "找不到可用的模板 docx。请用环境变量 REPORT_TEMPLATE 指定一个"
        "带学院样式（heading 1 / 标题2）的文件。"
    )

print(f"模板：{TPL}")
print(f"输出：{OUT}")

doc = Document(TPL)
body = doc.element.body
children = list(body)

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

# ── 1. 抓取模板格式 ────────────────────────────────────────
# 不按固定下标取。原模板的 heading 1 在 body 第 19 个元素，而自举生成物在第 16 个，
# 写死下标换个模板就错位。改成按样式名定位，两种模板都适用。
_STYLE_NAME = {}
for _s in doc.styles:
    try:
        _STYLE_NAME[_s.style_id] = (_s.name or "").lower()
    except Exception:
        pass

_H1_NAMES = {"heading 1", "标题 1", "标题1"}
_H2_NAMES = {"heading 2", "标题 2", "标题2"}
_BODY_NAMES = {"", "normal", "正文"}


def _style_of(ch):
    ppr = ch.find(W + "pPr")
    ps = ppr.find(W + "pStyle") if ppr is not None else None
    return ps.get(W + "val") if ps is not None else None


def _rpr_copy(p):
    for r in p.findall(W + "r"):
        rr = r.find(W + "rPr")
        if rr is not None:
            return copy.deepcopy(rr)
    return None


def _grab_by(names, after=None):
    """取第一个命中样式名的段落，返回 (pPr, rPr, 段落元素)"""
    seen = after is None
    for ch in children:
        if not seen:
            if ch is after:
                seen = True
            continue
        if ch.tag != W + "p":
            continue
        if _STYLE_NAME.get(_style_of(ch), "").lower() in names:
            ppr = ch.find(W + "pPr")
            return (
                copy.deepcopy(ppr) if ppr is not None else None,
                _rpr_copy(ch),
                ch,
            )
    return None, None, None


H1_PPR, H1_RPR, _h1 = _grab_by(_H1_NAMES)
H2_PPR, H2_RPR, _h2 = _grab_by(_H2_NAMES, after=_h1)

# 正文段落：二级标题之后第一个"没有专门样式"的段落
P_PPR, P_RPR = None, None
_started = False
for _ch in children:
    if _ch is _h2:
        _started = True
        continue
    if not _started or _ch.tag != W + "p":
        continue
    if _STYLE_NAME.get(_style_of(_ch), "") in _BODY_NAMES:
        _ppr = _ch.find(W + "pPr")
        P_PPR = copy.deepcopy(_ppr) if _ppr is not None else None
        P_RPR = _rpr_copy(_ch)
        break

assert H1_PPR is not None and H2_PPR is not None, "未取到模板标题样式"

# ── 2. 封面字段替换 ──
# 字段值可由环境变量覆盖，默认留空由使用者自己填，避免把示例人物信息带进别人的报告。
CV = {
    "title": os.environ.get("REPORT_TITLE", "校园数智化管理平台的设计与实现"),
    "course": os.environ.get("REPORT_COURSE", "Web 应用系统开发"),
    "college": os.environ.get("REPORT_COLLEGE", "                     "),
    "major": os.environ.get("REPORT_MAJOR", "                     "),
    "sid": os.environ.get("REPORT_SID", "                     "),
    "name": os.environ.get("REPORT_NAME", "                     "),
    "teacher": os.environ.get("REPORT_TEACHER", "                     "),
    "date": os.environ.get("REPORT_DATE", "2026 年 11 月"),
}


def set_line(par, value, keep_label=True):
    """保留 run0（标签），其余重建为一个带下划线的值 run"""
    runs = par.runs
    if not runs:
        return
    base = runs[0]
    for r in runs[1:]:
        r._element.getparent().remove(r._element)
    nr = par.add_run("\t" + value if keep_label else value)
    nr.font.name = "宋体"
    nr.font.size = base.font.size
    nr.font.bold = True
    nr.font.underline = True
    nr._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), "宋体")


for par in doc.paragraphs[:16]:
    t = par.text
    if "Internet协议原理与设计" in t:
        for r in par.runs:
            if "Internet协议原理与设计" in r.text:
                r.text = r.text.replace("Internet协议原理与设计", CV["course"])
    elif t.strip().startswith("设计题目"):
        set_line(par, CV["title"])
    elif t.replace(" ", "").startswith("学院"):
        set_line(par, CV["college"])
    elif t.replace(" ", "").startswith("专业"):
        set_line(par, CV["major"])
    elif t.replace(" ", "").startswith("学号"):
        set_line(par, CV["sid"])
    elif t.replace(" ", "").startswith("姓名"):
        set_line(par, CV["name"])
    elif t.strip().startswith("指导教师"):
        set_line(par, CV["teacher"])
    elif re.search(r"\d{4}\s*年", t):
        runs = par.runs
        if runs:
            for r in runs[1:]:
                r._element.getparent().remove(r._element)
            runs[0].text = CV["date"]

# 页眉里的课程名与个人信息
for sec in doc.sections:
    for hdr in (sec.header, sec.first_page_header):
        try:
            for par in hdr.paragraphs:
                txt = par.text
                if "Internet协议原理与设计" in txt:
                    new = txt.replace("Internet协议原理与设计", CV["course"])
                    new = new.replace("42212211", CV["sid"].strip())
                    new = new.replace("罗湘菲", CV["name"].strip())
                    new = new.replace("学号：", "学号：").replace("姓名：", "姓名：")
                    for r in list(par.runs)[1:]:
                        r._element.getparent().remove(r._element)
                    par.runs[0].text = new
        except Exception:
            pass

# ── 3. 删除目录与正文（保留封面 0..15 与 body 级 sectPr） ──
sect = body.find(W + "sectPr")
for ch in children[16:]:
    if ch is sect:
        continue
    body.remove(ch)

# ── 4. 内容构建工具 ──
def _mk(kind_ppr, kind_rpr):
    p = doc.add_paragraph()
    if kind_ppr is not None:
        p._p.insert(0, copy.deepcopy(kind_ppr))
    return p

def _run(p, text, rpr=None, size=None, bold=None, font=None, color=None):
    r = p.add_run(text)
    if rpr is not None:
        r._r.insert(0, copy.deepcopy(rpr))
    if font:
        r.font.name = font
        r._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), font)
    if size:
        r.font.size = Pt(size)
    if bold is not None:
        r.font.bold = bold
    if color:
        r.font.color.rgb = RGBColor.from_string(color)
    return r

def h1(text):
    p = _mk(H1_PPR, H1_RPR)
    _run(p, text, H1_RPR)

def h2(text):
    p = _mk(H2_PPR, H2_RPR)
    _run(p, text, H2_RPR)

def para(text, indent=True):
    p = _mk(P_PPR, P_RPR)
    r = _run(p, text, P_RPR)
    if indent:
        p.paragraph_format.first_line_indent = Pt(21)
    return p

def code(text):
    lines = text.strip("\n").split("\n")
    for i, line in enumerate(lines):
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.left_indent = Cm(0.75)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.line_spacing = 1.0
        r = p.add_run(line if line else " ")
        r.font.name = "Consolas"
        r._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), "宋体")
        r.font.size = Pt(8.5)
        r.font.color.rgb = RGBColor.from_string("1F2937")
        # 浅灰底纹
        shd = OxmlElement("w:shd")
        shd.set(qn("w:val"), "clear")
        shd.set(qn("w:fill"), "F6F8FA")
        p._p.get_or_add_pPr().append(shd)

def caption(text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(9)
    r = p.add_run(text)
    r.font.name = "宋体"
    r._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), "宋体")
    r.font.size = Pt(10.5)
    r.font.bold = True

def figure(path, cap):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(0)
    p.add_run().add_picture(os.path.join(FIGS, path), width=Cm(14.4))
    caption(cap)

def figure_pair(left, right, cap, width=6.7, gap="　"):
    """两张竖图并排（如手机截图）：同一段落里两个内联图片，中间用一个全角空格隔开"""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(0)
    p.add_run().add_picture(os.path.join(FIGS, left), width=Cm(width))
    p.add_run(gap)
    p.add_run().add_picture(os.path.join(FIGS, right), width=Cm(width))
    caption(cap)


def _cell(cell, text, bold=False, size=9.5, align=WD_ALIGN_PARAGRAPH.LEFT):
    cell.text = ""
    p = cell.paragraphs[0]
    p.alignment = align
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(1)
    p.paragraph_format.space_after = Pt(1)
    p.paragraph_format.line_spacing = 1.0
    r = p.add_run(text)
    r.font.name = "宋体"
    r._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), "宋体")
    r.font.size = Pt(size)
    r.font.bold = bold

def _borders(tbl):
    tblPr = tbl._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement("w:" + edge)
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), "BFC7D2")
        borders.append(el)
    tblPr.append(borders)

def table(cap, headers, rows, widths=None, first_col_bold=False):
    caption(cap)
    tbl = doc.add_table(rows=1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = True
    _borders(tbl)
    # 表头底纹
    for i, h in enumerate(headers):
        c = tbl.rows[0].cells[i]
        _cell(c, h, bold=True, size=9.5, align=WD_ALIGN_PARAGRAPH.CENTER)
        tcPr = c._tc.get_or_add_tcPr()
        shd = OxmlElement("w:shd")
        shd.set(qn("w:val"), "clear")
        shd.set(qn("w:fill"), "EEF2F7")
        tcPr.append(shd)
    for row in rows:
        cells = tbl.add_row().cells
        for i, v in enumerate(row):
            _cell(cells[i], str(v), bold=first_col_bold and i == 0,
                  align=WD_ALIGN_PARAGRAPH.CENTER if i > 0 and len(str(v)) <= 8 else WD_ALIGN_PARAGRAPH.LEFT)
    if widths:
        # 正文宽度只有 14.65cm，超宽的表按比例压缩，并固定列宽避免 Word 自动撑开
        TEXT_W = 14.4
        total = sum(widths)
        if total > TEXT_W:
            widths = [w * TEXT_W / total for w in widths]
        tbl.autofit = False
        layout = OxmlElement("w:tblLayout")
        layout.set(qn("w:type"), "fixed")
        tbl._tbl.tblPr.append(layout)
        for r in tbl.rows:
            for i, w in enumerate(widths):
                r.cells[i].width = Cm(w)
    # 表格后留白
    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(2)
    sp.paragraph_format.first_line_indent = Pt(0)
    for r in sp.runs:
        r.font.size = Pt(6)
    return tbl
