# -*- coding: utf-8 -*-
"""
生成小程序的图标与演示照片。

图标是矢量线条画的，改颜色只需重跑本脚本；
演示照片是示意插画，不涉及任何真实拍摄内容。

用法：python tools/gen-assets.py
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
IMAGES = os.path.join(ROOT, "images")

# 复用设计报告那套本地依赖
for p in (os.path.join(ROOT, "..", "tools", "report", "pylibs"), os.path.join(ROOT, "..", ".tmp", "pylibs")):
    if os.path.isdir(p) and p not in sys.path:
        sys.path.insert(0, p)

from PIL import Image, ImageDraw, ImageFont  # noqa: E402

GRAY = (138, 143, 153, 255)
BLUE = (37, 99, 235, 255)
FONT_PATH = "C:/Windows/Fonts/msyh.ttc"


def font(size):
    try:
        return ImageFont.truetype(FONT_PATH, size)
    except OSError:
        return None


# ─────────────────────────── 图标 ───────────────────────────


def draw_home(d, c):
    d.line([(13, 38), (40, 15), (67, 38)], fill=c, width=5, joint="curve")
    d.line([(23, 34), (23, 66), (57, 66), (57, 34)], fill=c, width=5, joint="curve")
    d.line([(35, 66), (35, 51), (45, 51), (45, 66)], fill=c, width=4, joint="curve")


def draw_list(d, c):
    for y in (24, 40, 56):
        d.ellipse([12, y - 4, 20, y + 4], fill=c)
        d.line([(28, y), (68, y)], fill=c, width=5)


def draw_bell(d, c):
    d.line([(26, 50), (28, 33), (33, 24), (40, 21), (47, 24), (52, 33), (54, 50)], fill=c, width=5, joint="curve")
    d.line([(18, 51), (62, 51)], fill=c, width=5)
    d.ellipse([35, 56, 45, 66], outline=c, width=4)
    d.line([(40, 15), (40, 21)], fill=c, width=5)


def draw_me(d, c):
    d.ellipse([30, 14, 50, 34], outline=c, width=5)
    d.arc([18, 38, 62, 84], 180, 360, fill=c, width=5)


ICONS = {"home": draw_home, "list": draw_list, "bell": draw_bell, "me": draw_me}


def build_icons():
    for name, fn in ICONS.items():
        for suffix, color in (("", GRAY), ("-on", BLUE)):
            img = Image.new("RGBA", (81, 81), (0, 0, 0, 0))
            d = ImageDraw.Draw(img)
            fn(d, color)
            out = os.path.join(IMAGES, "tab-%s%s.png" % (name, suffix))
            img.save(out)
            print("icon", os.path.basename(out))


# ────────────────────────── 演示照片 ──────────────────────────


def gradient(w, h, top, bottom):
    img = Image.new("RGB", (w, h), top)
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        d.line([(0, y), (w, y)], fill=c)
    return img


def label(img, text, sub, tone):
    d = ImageDraw.Draw(img)
    w, h = img.size
    # 底部信息条
    d.rectangle([0, h - 96, w, h], fill=(255, 255, 255))
    d.rectangle([0, h - 96, 8, h], fill=tone)
    f1 = font(30)
    f2 = font(20)
    if f1:
        d.text((28, h - 80), text, font=f1, fill=(16, 24, 40))
    if f2:
        d.text((28, h - 40), sub, font=f2, fill=(102, 112, 133))
    return img


def water_drop(d, cx, cy, s, fill):
    d.polygon([(cx, cy - s), (cx + s * 0.72, cy + s * 0.3), (cx, cy + s), (cx - s * 0.72, cy + s * 0.3)], fill=fill)
    d.ellipse([cx - s * 0.28, cy - s * 0.05, cx - s * 0.02, cy + s * 0.3], fill=(255, 255, 255))


def make_before(fn, title, sub, kind, tone):
    img = gradient(640, 480, (226, 232, 240), (203, 213, 225))
    d = ImageDraw.Draw(img)
    # 地面
    d.rectangle([0, 330, 640, 480], fill=(180, 190, 202))

    if kind == "leak":
        d.rectangle([90, 120, 550, 330], fill=(241, 245, 249), outline=(148, 163, 184), width=3)
        d.rectangle([140, 200, 300, 330], fill=(226, 232, 240))
        d.line([(140, 200), (300, 200)], fill=(148, 163, 184), width=3)
        d.ellipse([300, 236, 336, 260], fill=(148, 163, 184))
        for i, (x, y, s) in enumerate([(318, 280, 14), (330, 316, 9), (312, 340, 6)]):
            water_drop(d, x, y, s, (56, 132, 220))
        d.ellipse([230, 330, 420, 352], fill=(147, 197, 253))
    elif kind == "boxes":
        d.rectangle([100, 140, 540, 330], fill=(241, 245, 249), outline=(148, 163, 184), width=3)
        for i, x in enumerate((150, 245, 340, 435)):
            hh = 96 if i % 2 == 0 else 72
            d.rectangle([x, 330 - hh, x + 84, 330], fill=(214, 178, 140), outline=(168, 132, 96), width=3)
            d.line([(x, 330 - hh + 18), (x + 84, 330 - hh + 18)], fill=(168, 132, 96), width=2)
            d.line([(x + 42, 330 - hh), (x + 42, 330 - hh + 18)], fill=(168, 132, 96), width=2)
        d.line([(80, 330), (560, 330)], fill=(120, 132, 148), width=4)
    elif kind == "tap":
        # 水槽 + 龙头滴水：与「阀芯更换完成」的整改后照片配对
        d.rectangle([70, 120, 570, 330], fill=(241, 245, 249), outline=(148, 163, 184), width=3)
        d.rectangle([180, 250, 460, 330], fill=(226, 232, 240), outline=(148, 163, 184), width=3)
        d.line([(320, 150), (320, 214), (392, 214), (392, 246)], fill=(148, 163, 184), width=9, joint="curve")
        d.rectangle([300, 138, 344, 156], fill=(203, 213, 225))
        for x, y, s in ((392, 262, 11), (398, 292, 7)):
            water_drop(d, x, y, s, (56, 132, 220))
        d.ellipse([300, 300, 470, 322], fill=(147, 197, 253))
    elif kind == "trash":
        d.rectangle([120, 110, 520, 330], fill=(245, 247, 250), outline=(148, 163, 184), width=3)
        for i, (x, y, w2, h2) in enumerate([(160, 250, 70, 80), (250, 268, 56, 62), (330, 240, 64, 90), (410, 276, 48, 54)]):
            d.rectangle([x, y, x + w2, y + h2], fill=(148, 163, 184))
        for x, y in ((200, 220), (300, 236), (380, 210), (450, 246)):
            d.ellipse([x, y, x + 16, y + 16], fill=(120, 132, 148))
    label(img, title, sub, tone)
    img.save(os.path.join(IMAGES, fn))
    print("photo", fn)


def make_after(fn, title, sub, kind, tone):
    img = gradient(640, 480, (236, 253, 245), (209, 250, 229))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 330, 640, 480], fill=(167, 201, 178))

    if kind == "cool":
        d.rectangle([90, 110, 550, 330], fill=(248, 250, 252), outline=(148, 163, 184), width=3)
        d.rectangle([150, 150, 490, 230], fill=(226, 240, 255), outline=(148, 163, 184), width=3)
        for x in range(160, 490, 22):
            d.line([(x, 158), (x + 10, 222)], fill=(191, 219, 254), width=3)
        d.rectangle([150, 250, 320, 300], fill=(219, 234, 254))
        f = font(40)
        if f:
            d.text((380, 258), "25°C", font=f, fill=(21, 128, 61))
    elif kind == "clean":
        d.rectangle([100, 140, 540, 330], fill=(248, 250, 252), outline=(148, 163, 184), width=3)
        d.line([(80, 330), (560, 330)], fill=(120, 148, 132), width=4)
        # 干净的地面 + 对勾
        d.ellipse([270, 180, 370, 280], fill=(220, 252, 231))
        d.line([(295, 232), (318, 256), (348, 206)], fill=(22, 163, 74), width=9, joint="curve")
        f = font(26)
        if f:
            d.text((236, 292), "已清理 保持每日两次清运", font=f, fill=(21, 128, 61))
    elif kind == "clear":
        d.rectangle([100, 140, 540, 330], fill=(248, 250, 252), outline=(148, 163, 184), width=3)
        d.line([(80, 330), (560, 330)], fill=(120, 148, 132), width=4)
        d.rectangle([150, 250, 230, 330], fill=(226, 232, 240), outline=(148, 163, 184), width=2)
        d.ellipse([276, 186, 376, 286], fill=(220, 252, 231))
        d.line([(301, 238), (324, 262), (354, 212)], fill=(22, 163, 74), width=9, joint="curve")
        f = font(24)
        if f:
            d.text((160, 196), "通道畅通", font=f, fill=(21, 128, 61))
    elif kind == "faucet":
        d.rectangle([120, 150, 520, 330], fill=(248, 250, 252), outline=(148, 163, 184), width=3)
        d.rectangle([250, 300, 400, 330], fill=(203, 213, 225))
        d.line([(300, 300), (300, 250), (360, 250), (360, 280)], fill=(148, 163, 184), width=8, joint="curve")
        d.ellipse([276, 186, 376, 286], fill=(220, 252, 231))
        d.line([(301, 238), (324, 262), (354, 212)], fill=(22, 163, 74), width=9, joint="curve")
    elif kind == "ev":
        d.rectangle([100, 130, 540, 330], fill=(248, 250, 252), outline=(148, 163, 184), width=3)
        d.line([(80, 330), (560, 330)], fill=(120, 148, 132), width=4)
        # 提示牌
        d.rectangle([200, 180, 440, 300], fill=(254, 243, 199), outline=(245, 158, 11), width=3)
        f = font(28)
        if f:
            d.text((228, 198), "禁止楼道充电", font=f, fill=(180, 83, 9))
        f2 = font(20)
        if f2:
            d.text((228, 246), "已移至集中充电棚", font=f2, fill=(146, 64, 14))
    label(img, title, sub, tone)
    img.save(os.path.join(IMAGES, fn))
    print("photo", fn)


def main():
    os.makedirs(IMAGES, exist_ok=True)
    build_icons()

    make_before("demo-before-1.png", "整改前 · 卫生间软管渗漏", "3 号楼 402 室，地面已有积水", "leak", (220, 38, 38))
    make_before("demo-before-2.png", "整改前 · 消防通道堆物", "5 号楼 1 层东侧，通道被占用", "boxes", (220, 38, 38))
    make_before("demo-before-3.png", "整改前 · 垃圾房外溢", "4 号楼西侧，地面散落垃圾", "trash", (245, 158, 11))
    make_before("demo-before-4.png", "整改前 · 厨房水龙头滴水", "2 号楼 501 室，水槽长期积水", "tap", (220, 38, 38))

    make_after("demo-after-1.png", "整改后 · 空调温度已调整", "图书馆 4 层，设定 25℃ 并调整送风", "cool", (22, 163, 74))
    make_after("demo-after-2.png", "整改后 · 充电线路已清理", "3 号楼门厅，已张贴禁止提示", "ev", (22, 163, 74))
    make_after("demo-after-3.png", "整改后 · 阀芯更换完成", "2 号楼 501 室，试水无渗漏", "faucet", (22, 163, 74))
    make_after("demo-after-4.png", "整改后 · 垃圾房已清运", "4 号楼西侧，恢复每日两次清运", "clean", (22, 163, 74))
    make_after("demo-after-5.png", "整改后 · 通道已畅通", "5 号楼东侧，杂物已全部清走", "clear", (22, 163, 74))


if __name__ == "__main__":
    main()
