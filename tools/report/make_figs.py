# -*- coding: utf-8 -*-
"""生成设计报告用图（PIL 绘制，输出到同目录的 figs/）"""
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "figs")
os.makedirs(OUT, exist_ok=True)

FONT = "C:/Windows/Fonts/msyh.ttc"
FONT_B = "C:/Windows/Fonts/msyhbd.ttc"
SCALE = 2  # 2 倍绘制，插入文档后更清晰


def f(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size * SCALE, index=0)


INK = "#1e293b"
MUTED = "#64748b"
LINE = "#94a3b8"


def new(w, h):
    img = Image.new("RGB", (w * SCALE, h * SCALE), "white")
    return img, ImageDraw.Draw(img)


def rbox(d, x, y, w, h, fill, outline, text, fs=13, sub=None, bold=True, radius=8):
    d.rounded_rectangle([x * SCALE, y * SCALE, (x + w) * SCALE, (y + h) * SCALE],
                        radius=radius * SCALE, fill=fill, outline=outline, width=2 * SCALE)
    if sub:
        d.text(((x + w / 2) * SCALE, (y + h / 2 - 9) * SCALE), text, font=f(fs, bold),
               fill=INK, anchor="mm")
        d.text(((x + w / 2) * SCALE, (y + h / 2 + 11) * SCALE), sub, font=f(fs - 3, False),
               fill=MUTED, anchor="mm")
    else:
        d.text(((x + w / 2) * SCALE, (y + h / 2) * SCALE), text, font=f(fs, bold),
               fill=INK, anchor="mm")


def arrow(d, x1, y1, x2, y2, color=LINE, width=2):
    d.line([x1 * SCALE, y1 * SCALE, x2 * SCALE, y2 * SCALE], fill=color, width=width * SCALE)
    # 箭头
    import math
    ang = math.atan2(y2 - y1, x2 - x1)
    L = 8
    for s in (0.5, -0.5):
        d.line([x2 * SCALE, y2 * SCALE,
                (x2 - L * math.cos(ang - s)) * SCALE, (y2 - L * math.sin(ang - s)) * SCALE],
               fill=color, width=width * SCALE)


# ───────────── 图1：分层架构 ─────────────
def fig_arch():
    W, H = 780, 430
    img, d = new(W, H)
    bands = [
        ("表现层", "#eff6ff", "#bfdbfe", ["工作台", "检查评价", "工单中心", "四色分片图", "数据大屏", "配置后台"]),
        ("应用层", "#f0fdf4", "#bbf7d0", ["Server Actions", "建单 / 流转", "打分提交", "导出 CSV", "图片上传"]),
        ("领域层", "#fefce8", "#fde68a", ["状态机引擎", "可见性规则", "评分与定级", "影像留痕", "校验与守卫"]),
        ("数据层", "#fdf2f8", "#fbcfe8", ["Prisma ORM", "SQLite / PG", "本地磁盘 / 对象存储"]),
    ]
    y = 24
    for name, fill, stroke, items in bands:
        d.rectangle([24 * SCALE, y * SCALE, (24 + 92) * SCALE, (y + 74) * SCALE],
                    fill=fill, outline=stroke, width=2 * SCALE)
        d.text(((24 + 46) * SCALE, (y + 37) * SCALE), name, font=f(14, True), fill=INK, anchor="mm")
        n = len(items)
        gap = 8
        total_w = W - 24 - (24 + 92) - 16 - 16
        bw = (total_w - gap * (n - 1)) / n
        for i, it in enumerate(items):
            bx = 24 + 92 + 16 + i * (bw + gap)
            rbox(d, bx, y + 14, bw, 46, "white", stroke, it, fs=11, bold=False)
        y += 74 + 22
    # 层间箭头
    for i in range(3):
        yy = 24 + (i + 1) * (74 + 22) - 22
        arrow(d, W / 2, yy + 2, W / 2, yy + 18, MUTED)
    img.save(os.path.join(OUT, "arch.png"))


# ───────────── 图2：检查评价闭环 ─────────────
def fig_flow():
    W, H = 760, 250
    img, d = new(W, H)
    steps = ["选择片区\n开始检查", "逐项打分\n扣分填理由", "上传现场\n照片", "加权计算\n自动定级",
             "扣分生成\n整改工单", "物业处置\n传整改照", "师生确认\n归档"]
    cols = 4
    bw, bh = 146, 62
    gapx, gapy = 30, 54
    x0, y0 = 30, 40
    for i, s in enumerate(steps):
        r = i // cols
        c = i % cols
        if r == 1:  # 第二行反向
            c = cols - 1 - c
        x = x0 + c * (bw + gapx)
        y = y0 + r * (bh + gapy)
        fill = "#eff6ff" if i < 4 else "#f0fdf4"
        stroke = "#93c5fd" if i < 4 else "#86efac"
        rbox(d, x, y, bw, bh, fill, stroke, "", fs=11, bold=False)
        lines = s.split("\n")
        d.text(((x + bw / 2) * SCALE, (y + bh / 2 - 9) * SCALE), lines[0], font=f(11, True),
               fill=INK, anchor="mm")
        d.text(((x + bw / 2) * SCALE, (y + bh / 2 + 9) * SCALE), lines[1], font=f(10),
               fill=MUTED, anchor="mm")
    # 横向箭头（第 1 行）
    for i in range(cols - 1):
        x = x0 + i * (bw + gapx) + bw
        arrow(d, x, y0 + bh / 2, x + gapx - 4, y0 + bh / 2, MUTED)
    # 换行箭头
    x = x0 + (cols - 1) * (bw + gapx) + bw / 2
    arrow(d, x, y0 + bh, x, y0 + bh + gapy - 6, MUTED)
    # 第 2 行箭头（从右往左）
    for i in range(3):
        xr = x0 + (cols - 1 - i) * (bw + gapx)
        arrow(d, xr - 4, y0 + bh + gapy + bh / 2, xr - gapx + 4, y0 + bh + gapy + bh / 2, MUTED)
    # 阶段标注
    d.text((x0 * SCALE, 18 * SCALE), "① 检查与评价（社区处 / 物业）", font=f(11, True), fill="#1d4ed8")
    d.text(((x0 + 10) * SCALE, (y0 + bh + gapy - 26) * SCALE), "② 整改与闭环（物业处置 → 发起人确认）",
           font=f(11, True), fill="#15803d")
    img.save(os.path.join(OUT, "flow.png"))


# ───────────── 图3：工单状态机 ─────────────
def fig_state():
    W, H = 790, 300
    img, d = new(W, H)
    states = [("待受理", "PENDING"), ("已派单", "ASSIGNED"), ("处置中", "PROCESSING"),
              ("待确认", "CONFIRMING"), ("已完成", "DONE"), ("已归档", "ARCHIVED")]
    bw, bh = 100, 54
    gap = 22
    x0, y0 = 26, 96
    xs = []
    for i, (zh, en) in enumerate(states):
        x = x0 + i * (bw + gap)
        xs.append(x)
        fill = "#f8fafc" if i in (0, 5) else "#eff6ff"
        stroke = "#cbd5e1" if i in (0, 5) else "#93c5fd"
        rbox(d, x, y0, bw, bh, fill, stroke, zh, fs=12, sub=en)
    acts = ["派单", "开始处置", "回复结果", "确认完成", "归档"]
    for i, a in enumerate(acts):
        x1 = xs[i] + bw
        x2 = xs[i + 1]
        arrow(d, x1 + 2, y0 + bh / 2, x2 - 2, y0 + bh / 2, MUTED)
        d.text(((x1 + x2) / 2 * SCALE, (y0 - 10) * SCALE), a, font=f(9.5), fill="#334155", anchor="mm")
    # 退回 / 转办
    d.line([xs[1] * SCALE, (y0 + bh + 4) * SCALE, xs[1] * SCALE, (y0 + bh + 46) * SCALE],
           fill="#f59e0b", width=2 * SCALE)
    d.line([xs[1] * SCALE, (y0 + bh + 46) * SCALE, xs[0] * SCALE + bw / 2 * SCALE, (y0 + bh + 46) * SCALE],
           fill="#f59e0b", width=2 * SCALE)
    arrow(d, (xs[0] + bw / 2) * SCALE / SCALE, y0 + bh + 46, xs[0] + bw / 2, y0 + bh + 4, "#f59e0b")
    d.text(((xs[0] + bw / 2 + 6) * SCALE, (y0 + bh + 30) * SCALE), "转办 / 退回", font=f(9.5),
           fill="#b45309", anchor="lm")

    # 任意状态注释
    d.text((26 * SCALE, 30 * SCALE), "9 个动作：CREATE / ASSIGN / START / REPLY / TRANSFER / RETURN / CONFIRM / ARCHIVE / COMMENT",
           font=f(10, True), fill=INK)
    d.text((26 * SCALE, 50 * SCALE), "每个动作在状态机内声明「可执行角色 + 前置状态 + 是否要求整改照片」",
           font=f(9.5), fill=MUTED)
    d.text((26 * SCALE, 240 * SCALE), "闭环后不可回退：已归档工单只读，只能追加说明，保证考核数据不被改写",
           font=f(9.5), fill=MUTED)
    img.save(os.path.join(OUT, "state.png"))


fig_arch()
fig_flow()
fig_state()
print("图片已生成：", os.listdir(OUT))
