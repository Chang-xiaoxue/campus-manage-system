# -*- coding: utf-8 -*-
"""生成课程设计报告用图（PIL 绘制，输出到同目录的 figs/）

图号与正文一一对应：
  图2-1 rsc.png           请求在 App Router 中的三种边界
  图2-2 state.png         工单状态机
  图2-3 perm-flow.png     权限判定链
  图3-1 toolchain.png     开发工具链
  图4-1 arch.png          系统分层架构
  图4-2 modules.png       功能模块结构
  图4-3 er.png            核心实体关系
  图4-4 single-source.png 权限规则的单一真源
  图4-5 flow.png          检查评价闭环
  图4-6 photo.png         影像留痕
  图4-7 mp-pages.png      小程序页面结构
  图4-8 dual.png          双端共用状态机
  图5-1 coverage.png      测试覆盖
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "figs")
os.makedirs(OUT, exist_ok=True)

FONT = "C:/Windows/Fonts/msyh.ttc"
FONT_B = "C:/Windows/Fonts/msyhbd.ttc"
SCALE = 2  # 2 倍绘制，插入文档后更清晰

INK = "#1e293b"
MUTED = "#64748b"
LINE = "#94a3b8"
BLUE = ("#eff6ff", "#93c5fd")
GREEN = ("#f0fdf4", "#86efac")
AMBER = ("#fffbeb", "#fcd34d")
RED = ("#fef2f2", "#fca5a5")
SLATE = ("#f8fafc", "#cbd5e1")
VIOLET = ("#f5f3ff", "#c4b5fd")


def f(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size * SCALE, index=0)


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


def mtext(d, cx, cy, lines, fs=10, color=INK, bold=True, lh=15):
    """多行居中文字：首行加粗深色，其余行小一号浅色"""
    total = (len(lines) - 1) * lh
    for i, l in enumerate(lines):
        d.text((cx * SCALE, (cy - total / 2 + i * lh) * SCALE), l,
               font=f(fs if i == 0 else fs - 1, bold if i == 0 else False),
               fill=color if i == 0 else MUTED, anchor="mm")


def sbox(d, x, y, w, h, fill, outline, lines, fs=10, lh=15, radius=6):
    """多行文本框"""
    d.rounded_rectangle([x * SCALE, y * SCALE, (x + w) * SCALE, (y + h) * SCALE],
                        radius=radius * SCALE, fill=fill, outline=outline, width=2 * SCALE)
    mtext(d, x + w / 2, y + h / 2, lines, fs=fs, lh=lh)


def arrow(d, x1, y1, x2, y2, color=LINE, width=2):
    d.line([x1 * SCALE, y1 * SCALE, x2 * SCALE, y2 * SCALE], fill=color, width=width * SCALE)
    ang = math.atan2(y2 - y1, x2 - x1)
    L = 8
    for s in (0.5, -0.5):
        d.line([x2 * SCALE, y2 * SCALE,
                (x2 - L * math.cos(ang - s)) * SCALE, (y2 - L * math.sin(ang - s)) * SCALE],
               fill=color, width=width * SCALE)


def rel(d, pts, label=None, color=LINE, lab=None):
    """实体关系连线：细折线 + 可选基数标注（标注带白底，压线也看得清）"""
    for i in range(len(pts) - 1):
        d.line([pts[i][0] * SCALE, pts[i][1] * SCALE, pts[i + 1][0] * SCALE, pts[i + 1][1] * SCALE],
               fill=color, width=int(1.6 * SCALE))
    if label:
        if lab:
            mx, my = lab
        else:
            # 默认取最长一段的中点
            seg = max(range(len(pts) - 1),
                      key=lambda i: abs(pts[i + 1][0] - pts[i][0]) + abs(pts[i + 1][1] - pts[i][1]))
            mx = (pts[seg][0] + pts[seg + 1][0]) / 2
            my = (pts[seg][1] + pts[seg + 1][1]) / 2
        w = d.textlength(label, font=f(8.5)) / SCALE + 8
        d.rectangle([(mx - w / 2) * SCALE, (my - 8) * SCALE, (mx + w / 2) * SCALE, (my + 8) * SCALE],
                    fill="white")
        d.text((mx * SCALE, my * SCALE), label, font=f(8.5), fill=MUTED, anchor="mm")


def note(d, x, y, text, fs=9.5, color=MUTED, anchor="lm"):
    d.text((x * SCALE, y * SCALE), text, font=f(fs), fill=color, anchor=anchor)


def title(d, x, y, text, fs=11, color=INK):
    d.text((x * SCALE, y * SCALE), text, font=f(fs, True), fill=color, anchor="lm")


# ═════════════ 图2-1 三种边界 ═════════════
def fig_rsc():
    W, H = 800, 352
    img, d = new(W, H)
    title(d, 24, 22, "同一个请求，三种执行边界：页面渲染 / 用户交互 / 会话校验", fs=11.5)
    lanes = [
        ("① 页面请求", BLUE, [("地址栏 / Link", 110), ("Server Component", 150),
                            ("Prisma 查询", 110), ("HTML + RSC", 170)]),
        ("② 表单与按钮", GREEN, [("Client Component", 110), ("Server Action", 150),
                             ("校验 + 写库", 110), ("revalidatePath", 170)]),
        ("③ 会话与准入", AMBER, [("httpOnly Cookie", 110), ("middleware.ts", 150),
                            ("requireRole()", 110), ("放行 / 跳登录", 170)]),
    ]
    y = 52
    for name, (fill, stroke), items in lanes:
        note(d, 24, y + 29, name, fs=9.5, color="#334155")
        x = 122
        for i, (txt, w) in enumerate(items):
            rbox(d, x, y, w, 58, fill, stroke, txt, fs=9.5, bold=False)
            if i < len(items) - 1:
                arrow(d, x + w + 3, y + 29, x + w + 26, y + 29, MUTED)
            x += w + 29
        y += 96
    note(d, 24, 330, "Web 端没有独立的 API 层：写操作走 Server Action，读操作在服务端组件里直接查询，"
                     "浏览器只拿到序列化后的结果。", fs=9)
    img.save(os.path.join(OUT, "rsc.png"))


# ═════════════ 图2-3 权限判定链 ═════════════
def fig_perm_flow():
    W, H = 800, 300
    img, d = new(W, H)
    title(d, 24, 22, "一次受控访问要过的五道关", fs=11.5)
    steps = [
        ("① 读取会话", "Cookie 中的", "JWT 令牌"),
        ("② 验签解密", "jose 校验签名", "与过期时间"),
        ("③ 取用户", "查询 role", "与 deptId"),
        ("④ 页面准入", "requireRole", "拦截整组路由"),
        ("⑤ 数据过滤", "buildWhere", "拼进查询条件"),
    ]
    w, gap = 140, 17
    x = 24
    for i, (t1, t2, t3) in enumerate(steps):
        fill, stroke = (BLUE, GREEN, AMBER, VIOLET, SLATE)[i]
        sbox(d, x, 58, w, 76, fill, stroke, [t1, t2, t3], fs=10, lh=15)
        if i < 4:
            arrow(d, x + w + 2, 96, x + w + gap - 2, 96, MUTED)
        x += w + gap
    # 判定分支：五关都过才算通过
    mid = 24 + 2 * (w + gap) + w / 2
    d.line([mid * SCALE, 136 * SCALE, mid * SCALE, 178 * SCALE], fill=MUTED, width=2 * SCALE)
    d.line([230 * SCALE, 178 * SCALE, 570 * SCALE, 178 * SCALE], fill=MUTED, width=2 * SCALE)
    note(d, mid + 8, 170, "判定", fs=9, color="#334155")
    arrow(d, 230, 178, 230, 206, MUTED)
    arrow(d, 570, 178, 570, 206, MUTED)
    sbox(d, 110, 208, 240, 54, GREEN[0], GREEN[1], ["通过：按部门与归属缩小到本人可见"], fs=9.5)
    sbox(d, 450, 208, 240, 54, RED[0], RED[1], ["不通过：返回 404 或重定向 /login"], fs=9.5)
    note(d, 24, 285, "第 ④ 关只解决「这个角色能不能进这个页面」，第 ⑤ 关才解决「能看见哪几条数据」——"
                     "两者缺一不可。", fs=9)
    img.save(os.path.join(OUT, "perm-flow.png"))


# ═════════════ 图3-1 工具链 ═════════════
def fig_toolchain():
    W, H = 800, 320
    img, d = new(W, H)
    title(d, 24, 22, "开发工具链：按环节归组的常用工具", fs=11.5)
    cols = [
        ("编码与调试", SLATE, ["VS Code", "浏览器 DevTools"]),
        ("运行时与框架", BLUE, ["Node.js 22", "Next.js 15", "React 19 + TS 5.7"]),
        ("数据与样式", GREEN, ["Prisma 6", "SQLite", "Tailwind CSS 3.4"]),
        ("安全与交付", AMBER, ["jose / bcryptjs", "验收脚本", "Git + GitHub"]),
    ]
    w, gap = 178, 18
    x = 24
    for name, (fill, stroke), items in cols:
        d.rounded_rectangle([x * SCALE, 54 * SCALE, (x + w) * SCALE, 84 * SCALE],
                            radius=6 * SCALE, fill=stroke, outline=stroke, width=SCALE)
        d.text(((x + w / 2) * SCALE, 69 * SCALE), name, font=f(10.5, True), fill=INK, anchor="mm")
        y = 92
        for it in items:
            rbox(d, x, y, w, 42, "white", stroke, it, fs=10, bold=False)
            y += 52
        if x + w + gap < 780:
            arrow(d, x + w + 4, 69, x + w + gap - 4, 69, MUTED)
        x += w + gap
    note(d, 24, 292, "小程序端另需微信开发者工具做编译与真机调试；本机未安装时，可直接在预览面板里查看效果。", fs=9)
    img.save(os.path.join(OUT, "toolchain.png"))


# ═════════════ 图4-2 功能模块 ═════════════
def fig_modules():
    W, H = 800, 400
    img, d = new(W, H)
    d.rounded_rectangle([300 * SCALE, 18 * SCALE, 500 * SCALE, 64 * SCALE], radius=8 * SCALE,
                        fill="#1e293b", outline="#1e293b", width=2 * SCALE)
    d.text((400 * SCALE, 41 * SCALE), "校园数智化管理平台", font=f(11, True), fill="white", anchor="mm")
    groups = [
        ("业务前台", BLUE, ["检查评价与打分", "报修 / 投诉 / 隐患", "工单中心与详情", "片区四色图", "工作日志", "数据大屏"]),
        ("管理后台", GREEN, ["用户与角色", "部门与楼宇", "片区划分", "检查模板", "评分标准"]),
        ("移动端小程序", VIOLET, ["工作台", "工单列表", "现场上报", "工单详情", "消息", "身份切换"]),
        ("平台能力", AMBER, ["状态机引擎", "数据级权限", "影像留痕", "列表导出", "附件上传", "启动与自检"]),
    ]
    w, gap = 182, 14
    x0 = 24
    d.line([400 * SCALE, 64 * SCALE, 400 * SCALE, 88 * SCALE], fill=MUTED, width=2 * SCALE)
    d.line([(x0 + w / 2) * SCALE, 88 * SCALE, (x0 + 3 * (w + gap) + w / 2) * SCALE, 88 * SCALE],
           fill=MUTED, width=2 * SCALE)
    for gi, (name, (fill, stroke), items) in enumerate(groups):
        x = x0 + gi * (w + gap)
        d.line([(x + w / 2) * SCALE, 88 * SCALE, (x + w / 2) * SCALE, 100 * SCALE],
               fill=MUTED, width=2 * SCALE)
        d.rounded_rectangle([x * SCALE, 100 * SCALE, (x + w) * SCALE, 130 * SCALE],
                            radius=6 * SCALE, fill=stroke, outline=stroke, width=SCALE)
        d.text(((x + w / 2) * SCALE, 115 * SCALE), name, font=f(10.5, True), fill=INK, anchor="mm")
        y = 140
        for it in items:
            rbox(d, x, y, w, 34, fill, stroke, it, fs=9.5, bold=False, radius=5)
            y += 40
    note(d, 24, 390, "四类业务共用一套工单模型与状态机，差异只体现在表单字段、可见角色和必填项上。", fs=9)
    img.save(os.path.join(OUT, "modules.png"))


# ═════════════ 图4-3 ER ═════════════
def fig_er():
    W, H = 800, 452
    img, d = new(W, H)
    title(d, 24, 18, "核心实体关系（实体名 / 关键字段）", fs=11.5)

    def ent(x, y, w, name, fields, fill="#fff", stroke="#cbd5e1"):
        d.rounded_rectangle([x * SCALE, y * SCALE, (x + w) * SCALE, (y + 52) * SCALE],
                            radius=6 * SCALE, fill=fill, outline=stroke, width=2 * SCALE)
        d.line([x * SCALE, (y + 20) * SCALE, (x + w) * SCALE, (y + 20) * SCALE],
               fill=stroke, width=SCALE)
        d.text(((x + 10) * SCALE, (y + 10) * SCALE), name, font=f(10, True), fill=INK, anchor="lm")
        d.text(((x + 10) * SCALE, (y + 35) * SCALE), fields, font=f(8.5), fill=MUTED, anchor="lm")

    ent(26, 26, 170, "Dept 部门", "name · type · active", "#f8fafc", "#cbd5e1")
    ent(230, 26, 170, "Building 楼宇", "code · orderNo", "#f8fafc", "#cbd5e1")
    ent(444, 26, 200, "InspectTemplate", "name · version", "#eff6ff", "#93c5fd")

    ent(26, 116, 170, "User 用户", "role · deptId · phone", "#f8fafc", "#cbd5e1")
    ent(230, 116, 170, "Zone 片区", "buildingId · shapeJson", "#f8fafc", "#cbd5e1")
    ent(444, 116, 200, "Inspect 检查", "zoneId · totalScore · level", "#eff6ff", "#93c5fd")

    ent(230, 250, 190, "Ticket 工单", "type · status · dueAt", "#fefce8", "#fde68a")
    ent(444, 210, 200, "InspectScore 评分", "itemId · score · photos", "#eff6ff", "#93c5fd")
    ent(444, 330, 200, "TicketLog 流水", "action · from→to · stage", "#fefce8", "#fde68a")

    rel(d, [(111, 78), (111, 116)], "1 : n")
    rel(d, [(315, 78), (315, 116)], "1 : n")
    rel(d, [(544, 78), (544, 116)], "1 : n")
    rel(d, [(400, 142), (444, 142)], "1 : n")
    rel(d, [(315, 168), (315, 250)], "1 : n")
    rel(d, [(111, 168), (111, 276), (230, 276)], "1 : n", lab=(176, 262))
    rel(d, [(544, 168), (544, 210)], "1 : n")
    rel(d, [(470, 168), (470, 190), (410, 190), (410, 250)], "生成", "#d97706", lab=(440, 190))
    rel(d, [(420, 282), (470, 282), (470, 330)], "1 : n", lab=(494, 306))

    d.rounded_rectangle([26 * SCALE, 340 * SCALE, 200 * SCALE, 414 * SCALE], radius=6 * SCALE,
                        fill="#f8fafc", outline="#e2e8f0", width=SCALE)
    note(d, 40, 360, "图例", fs=10, color=INK)
    note(d, 40, 380, "1 : n  一对多", fs=9)
    note(d, 40, 398, "橙色连线  检查扣分自动生成工单", fs=9)
    note(d, 214, 430, "另有两张表未画出：Attachment（附件）、StandardItem（评分标准条目），"
                      "分别挂在工单与检查项下。", fs=9)
    img.save(os.path.join(OUT, "er.png"))


# ═════════════ 图4-4 单一真源 ═════════════
def fig_single_source():
    W, H = 800, 300
    img, d = new(W, H)
    title(d, 24, 20, "可见性规则写两遍，就一定会漂移", fs=11.5)

    d.rounded_rectangle([24 * SCALE, 42 * SCALE, 388 * SCALE, 240 * SCALE], radius=8 * SCALE,
                        fill="#fef2f2", outline="#fca5a5", width=2 * SCALE)
    note(d, 40, 60, "反例：列表与详情各写一套条件", fs=10, color="#991b1b")
    rbox(d, 46, 78, 150, 44, "white", "#fca5a5", "列表页 where", fs=9.5, bold=False)
    rbox(d, 214, 78, 150, 44, "white", "#fca5a5", "详情页 where", fs=9.5, bold=False)
    rbox(d, 46, 140, 318, 44, "#fee2e2", "#f87171",
         "同一物业人员，两个页面判定不一致", fs=9, bold=False)
    note(d, 46, 200, "列表里看不到的工单，改一下 URL 就能打开；", fs=9, color="#991b1b")
    note(d, 46, 220, "改一处忘另一处，越权就这样漏出去。", fs=9, color="#991b1b")

    d.rounded_rectangle([412 * SCALE, 42 * SCALE, 776 * SCALE, 240 * SCALE], radius=8 * SCALE,
                        fill="#f0fdf4", outline="#86efac", width=2 * SCALE)
    note(d, 428, 60, "本系统：条件只写一次", fs=10, color="#166534")
    rbox(d, 440, 76, 302, 42, "white", "#86efac", "access.ts  buildTicketWhere()", fs=9.5, bold=False)
    arrow(d, 526, 118, 500, 146, "#16a34a")
    arrow(d, 656, 118, 690, 146, "#16a34a")
    rbox(d, 440, 148, 140, 44, "#dcfce7", "#4ade80", "列表查询 where", fs=9, bold=False)
    rbox(d, 620, 148, 140, 44, "#dcfce7", "#4ade80", "详情 count 校验", fs=9, bold=False)
    note(d, 428, 208, "两条路径调用同一个函数，条件必然一致；", fs=9, color="#166534")
    note(d, 428, 226, "详情多花一次 count，换来的是不可能越权。", fs=9, color="#166534")

    note(d, 24, 272, "判断依据：角色 → 是否本人上报 → 是否本人承办 → 是否同部门 → 是否领导全局视角。",
         fs=9)
    img.save(os.path.join(OUT, "single-source.png"))


# ═════════════ 图4-6 影像留痕 ═════════════
def fig_photo():
    W, H = 780, 268
    img, d = new(W, H)

    def shot(x, y, tag, tag_color, cap1, cap2):
        d.rounded_rectangle([x * SCALE, y * SCALE, (x + 150) * SCALE, (y + 108) * SCALE],
                            radius=8 * SCALE, fill="#f1f5f9", outline="#cbd5e1", width=2 * SCALE)
        d.ellipse([(x + 20) * SCALE, (y + 18) * SCALE, (x + 44) * SCALE, (y + 42) * SCALE],
                  fill="#fbbf24")
        d.polygon([(x + 10) * SCALE, (y + 92) * SCALE, (x + 66) * SCALE, (y + 38) * SCALE,
                   (x + 122) * SCALE, (y + 92) * SCALE], fill="#94a3b8")
        d.polygon([(x + 74) * SCALE, (y + 92) * SCALE, (x + 112) * SCALE, (y + 56) * SCALE,
                   (x + 144) * SCALE, (y + 92) * SCALE], fill="#cbd5e1")
        d.rounded_rectangle([(x + 8) * SCALE, (y + 8) * SCALE, (x + 66) * SCALE, (y + 28) * SCALE],
                            radius=4 * SCALE, fill="white", outline=tag_color, width=SCALE)
        d.text(((x + 37) * SCALE, (y + 18) * SCALE), tag, font=f(8.5, True), fill=tag_color, anchor="mm")
        note(d, x + 76, y + 130, cap1, fs=9.5, color=INK)
        note(d, x + 76, y + 148, cap2, fs=9, color=MUTED)

    shot(30, 34, "BEFORE", "#1d4ed8", "① 上报时拍摄", "由上报人上传，stage=BEFORE")
    shot(300, 34, "AFTER", "#15803d", "② 处置后补拍", "REPLY 动作强制，stage=AFTER")
    shot(570, 34, "对比", "#7c3aed", "③ 详情页并排展示", "同一时间线内前后核对")
    arrow(d, 186, 88, 292, 88, MUTED)
    arrow(d, 456, 88, 562, 88, MUTED)
    note(d, 30, 210, "规则写在状态机里而不是页面上：REPLY 动作声明 requirePhoto=true，"
                     "少一张整改照，提交按钮直接不成立。", fs=9)
    note(d, 30, 234, "附件按文件头魔数判断真实类型，不信任浏览器上报的 Content-Type，"
                     "避免把脚本改个后缀传上来。", fs=9)
    img.save(os.path.join(OUT, "photo.png"))


# ═════════════ 图4-7 小程序页面结构 ═════════════
def fig_mp_pages():
    W, H = 780, 372
    img, d = new(W, H)
    d.rounded_rectangle([40 * SCALE, 26 * SCALE, 240 * SCALE, 352 * SCALE], radius=18 * SCALE,
                        fill="white", outline="#334155", width=3 * SCALE)
    d.rounded_rectangle([40 * SCALE, 26 * SCALE, 240 * SCALE, 62 * SCALE], radius=12 * SCALE,
                        fill="#1e293b")
    d.text((140 * SCALE, 44 * SCALE), "校园管家", font=f(10, True), fill="white", anchor="mm")
    # 问候 + 指标卡
    d.rectangle([48 * SCALE, 70 * SCALE, 232 * SCALE, 128 * SCALE], fill="#eff6ff")
    d.rounded_rectangle([48 * SCALE, 70 * SCALE, 232 * SCALE, 128 * SCALE], radius=8 * SCALE,
                        fill="#eff6ff", outline="#bfdbfe", width=SCALE)
    mtext(d, 140, 99, ["今日待办 6 项", "超期 2 项 · 闭环率 64%"], fs=9.5, lh=14)
    # 快捷入口
    for i, (t, c) in enumerate([("报修", "#2563eb"), ("投诉", "#7c3aed"), ("隐患", "#dc2626")]):
        bx = 48 + i * 62
        d.rounded_rectangle([bx * SCALE, 140 * SCALE, (bx + 56) * SCALE, 196 * SCALE],
                            radius=6 * SCALE, fill="#f8fafc", outline="#e2e8f0", width=SCALE)
        d.text(((bx + 28) * SCALE, 160 * SCALE), "·", font=f(11, True), fill=c, anchor="mm")
        d.text(((bx + 28) * SCALE, 182 * SCALE), t, font=f(8.5), fill=INK, anchor="mm")
    # 待办列表
    note(d, 48, 212, "待我处理", fs=8.5, color=INK)
    for i in range(2):
        y = 224 + i * 44
        d.rounded_rectangle([48 * SCALE, y * SCALE, 232 * SCALE, (y + 38) * SCALE], radius=6 * SCALE,
                            fill="white", outline="#e2e8f0", width=SCALE)
        d.rectangle([48 * SCALE, (y + 8) * SCALE, 51 * SCALE, (y + 30) * SCALE], fill="#f59e0b")
        d.text((60 * SCALE, (y + 13) * SCALE), "1号楼东片区 · 地面湿滑", font=f(8), fill=INK,
               anchor="lm")
        d.text((60 * SCALE, (y + 28) * SCALE), "处置中 · 剩余 5 小时", font=f(7.5), fill=MUTED,
               anchor="lm")
    # tab bar
    d.line([40 * SCALE, 300 * SCALE, 240 * SCALE, 300 * SCALE], fill="#e2e8f0", width=SCALE)
    tabs = ["工作台", "工单", "消息", "我的"]
    for i, t in enumerate(tabs):
        cx = 66 + i * 50
        d.rounded_rectangle([(cx - 12) * SCALE, 312 * SCALE, (cx + 12) * SCALE, 328 * SCALE],
                            radius=4 * SCALE, fill="#dbeafe" if i == 0 else "#f1f5f9")
        d.text((cx * SCALE, 320 * SCALE), "·", font=f(9, True),
               fill="#2563eb" if i == 0 else MUTED, anchor="mm")
        d.text((cx * SCALE, 340 * SCALE), t, font=f(8.5, i == 0), fill=INK if i == 0 else MUTED,
               anchor="mm")
    note(d, 24, 16, "四个 tab 页", fs=9.5, color="#334155")

    note(d, 276, 50, "另有两个非 tab 页（带参数跳转）", fs=10, color=INK)
    pages = [
        ("上报页 pages/create", ["?type=REPAIR / COMPLAINT / SAFETY", "选类型后动态出字段，可拍照"], GREEN, 70),
        ("详情页 pages/ticket-detail", ["?id=<工单号>", "按身份算可用动作，前后照片对比"], AMBER, 186),
    ]
    for name, subs, (fill, stroke), y in pages:
        rbox(d, 276, y, 340, 40, fill, stroke, name, fs=9.5, bold=False)
        for j, s in enumerate(subs):
            note(d, 288, y + 62 + j * 18, s, fs=9)
    arrow(d, 248, 168, 272, 90, MUTED)
    arrow(d, 248, 236, 272, 206, MUTED)

    note(d, 276, 302, "tab 页不能带业务类型参数，所以上报不做成 tab：", fs=9)
    note(d, 276, 322, "从工作台的三个快捷入口进入，用 type 决定表单字段。", fs=9)
    img.save(os.path.join(OUT, "mp-pages.png"))


# ═════════════ 图4-8 双端共用 ═════════════
def fig_dual():
    W, H = 780, 300
    img, d = new(W, H)
    title(d, 24, 22, "同一套流转规则，两种运行环境", fs=11.5)
    sbox(d, 24, 52, 330, 96, "#eff6ff", "#93c5fd",
         ["Web 管理后台", "Next.js 15 + Server Actions + Prisma + SQLite",
          "学校电脑上开，做配置、批量处理、看大屏"], fs=10, lh=17)
    sbox(d, 426, 52, 330, 96, "#f5f3ff", "#c4b5fd",
         ["微信小程序", "原生 WXML / WXSS / JS + 本地 store",
          "手机上用，做现场上报、拍照、接单处置"], fs=10, lh=17)
    arrow(d, 189, 152, 300, 186, MUTED)
    arrow(d, 591, 152, 480, 186, MUTED)
    d.rounded_rectangle([180 * SCALE, 188 * SCALE, 600 * SCALE, 254 * SCALE], radius=8 * SCALE,
                        fill="#fffbeb", outline="#fcd34d", width=2 * SCALE)
    mtext(d, 390, 221, ["共用的流转规则", "6 个状态 · 9 个动作 · 谁能做 / 前置状态 / 是否强制拍照"],
          fs=10, lh=16)
    note(d, 24, 282, "Web 侧是 src/lib/workflow/*.ts，小程序侧是 utils/workflow.js —— 逻辑逐条移植，"
                     "不是重新实现的第二套。", fs=9)
    img.save(os.path.join(OUT, "dual.png"))


# ═════════════ 图5-1 测试覆盖 ═════════════
def fig_coverage():
    W, H = 780, 320
    img, d = new(W, H)
    title(d, 24, 22, "六组自动化用例，共 97 项，全部通过", fs=11.5)
    rows = [
        ("后台 CRUD", 24), ("小程序流程", 37), ("状态机", 12), ("列表与导出", 12),
        ("权限", 8), ("附件上传", 4),
    ]
    maxv = 37
    y = 54
    for name, v in rows:
        note(d, 24, y + 12, name, fs=9.5, color=INK)
        bw = 285 * v / maxv
        d.rounded_rectangle([150 * SCALE, (y + 3) * SCALE, (150 + bw) * SCALE, (y + 22) * SCALE],
                            radius=4 * SCALE, fill="#dbeafe", outline="#93c5fd", width=SCALE)
        d.text(((158 + bw) * SCALE, (y + 12) * SCALE), f"{v} / {v} 通过", font=f(9, True),
               fill="#1d4ed8", anchor="lm")
        y += 36
    d.line([150 * SCALE, 274 * SCALE, 435 * SCALE, 274 * SCALE], fill="#cbd5e1", width=SCALE)
    note(d, 150, 288, "横轴按用例条数缩放", fs=8.5)
    note(d, 536, 62, "状态机 12 条用例：", fs=9, color=INK)
    note(d, 536, 82, "9 条正向流转", fs=9)
    note(d, 536, 102, "3 条越权或越状态", fs=9)
    note(d, 536, 122, "的反向用例", fs=9)
    note(d, 536, 158, "后台 24 条：", fs=9, color=INK)
    note(d, 536, 178, "用户 / 部门 / 片区", fs=9)
    note(d, 536, 198, "模板 / 标准 / 概览", fs=9)
    img.save(os.path.join(OUT, "coverage.png"))


# ═════════════ 图4-7 附件上传链路 ═════════════
def fig_upload():
    W, H = 800, 286
    img, d = new(W, H)
    title(d, 24, 22, "一张现场照片从手机到详情页要过的五步", fs=11.5)
    steps = [
        ("① 选择图片", "相册 / 拍照", BLUE),
        ("② 提交接口", "multipart 上传", BLUE),
        ("③ 魔数嗅探", "读文件头判类型", AMBER),
        ("④ 落盘改名", "uploads/年月/随机名", GREEN),
        ("⑤ 回写留痕", "photos + stage", GREEN),
    ]
    w, gap = 142, 15
    x = 24
    for i, (t1, t2, (fill, stroke)) in enumerate(steps):
        sbox(d, x, 58, w, 70, fill, stroke, [t1, t2], fs=10, lh=16)
        if i < 4:
            arrow(d, x + w + 2, 93, x + w + gap - 2, 93, MUTED)
        x += w + gap
    # 拒绝分支
    arrow(d, 24 + 2 * (w + gap) + w / 2, 128, 24 + 2 * (w + gap) + w / 2, 168, MUTED)
    sbox(d, 24 + 2 * (w + gap) - 90, 170, 260, 56, RED[0], RED[1],
         ["不是白名单内的图片：直接 400"], fs=9.5)
    note(d, 24 + 2 * (w + gap) + w / 2 + 8, 148, "类型不符", fs=8.5, color="#b91c1c")
    note(d, 24, 246, "返回的是相对路径而不是外链，留痕时用正则白名单再校验一次；扩展名取自嗅探结果，"
                     "不取用户上传的文件名。", fs=9)
    note(d, 24, 268, "单次最多 6 张、单张不超过 5MB，超限在接口层拒绝，不进入磁盘。", fs=9)
    img.save(os.path.join(OUT, "upload.png"))


# ═════════════ 图4-8 停用与删除护栏 ═════════════
def fig_guard():
    W, H = 800, 292
    img, d = new(W, H)
    title(d, 24, 22, "同一条配置的三种命运：先问有没有被用过，再问有没有在办", fs=11.5)
    cards = [
        ("场景一", "已被业务引用", "名下有人员、有检查记录，\n或挂着未闭环的工单", "拒绝操作", RED, "先清空在办业务再停用"),
        ("场景二", "已被引用但已办结", "引用关系全部处于终态，\n停用不影响任何在办流程", "停用", GREEN, "历史记录与统计口径保留"),
        ("场景三", "从未被引用", "刚建错的空记录，\n没有任何外键指向它", "删除", SLATE, "入口只对 LEADER 开放"),
    ]
    w, gap = 244, 16
    for i, (tag, cond, body, act, (fill, stroke), tip) in enumerate(cards):
        x = 24 + i * (w + gap)
        d.rounded_rectangle([x * SCALE, 48 * SCALE, (x + w) * SCALE, 232 * SCALE],
                            radius=8 * SCALE, fill="#fbfdff", outline="#dbe3ec", width=2 * SCALE)
        d.rounded_rectangle([(x + 14) * SCALE, 60 * SCALE, (x + 74) * SCALE, 84 * SCALE],
                            radius=12 * SCALE, fill="#f1f5f9", outline="#e2e8f0", width=SCALE)
        d.text(((x + 44) * SCALE, 72 * SCALE), tag, font=f(9, True), fill=MUTED, anchor="mm")
        d.text(((x + 14) * SCALE, 104 * SCALE), cond, font=f(10.5, True), fill=INK, anchor="lm")
        for j, line in enumerate(body.split("\n")):
            note(d, x + 14, 128 + j * 18, line, fs=9)
        d.rounded_rectangle([(x + 14) * SCALE, 172 * SCALE, (x + w - 14) * SCALE, 204 * SCALE],
                            radius=6 * SCALE, fill=fill, outline=stroke, width=2 * SCALE)
        d.text(((x + w / 2) * SCALE, 188 * SCALE), act, font=f(10, True), fill=INK, anchor="mm")
        note(d, x + 14, 220, tip, fs=8.5)
    note(d, 24, 262, "原则：停用不等于删除。外键指向的记录始终有效，考核时不会出现“经办人已不存在”的空洞；"
                     "删除只留给真正的误建数据。", fs=9)
    note(d, 24, 282, "三条规则分别落在部门、楼宇片区、检查模板三处，判定代码与提示文案共用同一份常量。", fs=9)
    img.save(os.path.join(OUT, "guard.png"))


# ═════════════ 图4-11 工程结构 ═════════════
def fig_tree():
    W, H = 800, 348
    img, d = new(W, H)
    title(d, 26, 16, "工程目录：业务代码、脚本与文档各自归位", fs=11.5)
    note(d, 26, 42, "campus-manage-system/", fs=10, color=INK)
    rows = [
        ("src/app/", "页面路由，21 个页面；路由组 (console) 统一做角色校验"),
        ("src/lib/workflow/", "状态机、动作表、三层校验（纯函数，可独立测试）"),
        ("src/lib/", "权限 where 构造、校验、格式化、常量"),
        ("prisma/", "schema 与种子数据（8 用户 / 12 片区 / 43 工单）"),
        ("miniprogram/", "小程序原生工程：六个页面、workflow 与 store"),
        ("scripts/", "环境准备、端口预检、孤儿文件清理、验收脚本"),
        ("tools/report/", "本报告的生成脚本与配图脚本"),
        ("docs/", "设计文档、生产化差异清单与报告成品"),
    ]
    x0, y0 = 26, 62
    d.line([112 * SCALE, 52 * SCALE, 112 * SCALE, (y0 + 7 * 30 + 10) * SCALE],
           fill="#cbd5e1", width=int(1.8 * SCALE))
    for i, (path, desc) in enumerate(rows):
        y = y0 + i * 30
        d.line([112 * SCALE, (y + 9) * SCALE, 132 * SCALE, (y + 9) * SCALE],
               fill="#cbd5e1", width=int(1.8 * SCALE))
        d.rounded_rectangle([134 * SCALE, y * SCALE, 300 * SCALE, (y + 20) * SCALE],
                            radius=4 * SCALE, fill="#eff6ff", outline="#bfdbfe", width=SCALE)
        d.text((144 * SCALE, (y + 10) * SCALE), path, font=f(9.5, True), fill="#1e3a8a", anchor="lm")
        note(d, 312, y + 10, desc, fs=9)
    note(d, 26, 320, "约定：页面只调 lib 与 Server Action，不直接写 SQL；脚本只依赖 Node 内置模块，"
                     "保证换机器不用重装依赖。", fs=9)
    img.save(os.path.join(OUT, "tree.png"))


# ═════════════ 图4-1 分层架构 ═════════════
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
    for i in range(3):
        yy = 24 + (i + 1) * (74 + 22) - 22
        arrow(d, W / 2, yy + 2, W / 2, yy + 18, MUTED)
    img.save(os.path.join(OUT, "arch.png"))


# ═════════════ 图4-5 检查评价闭环 ═════════════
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
        if r == 1:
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
    for i in range(cols - 1):
        x = x0 + i * (bw + gapx) + bw
        arrow(d, x, y0 + bh / 2, x + gapx - 4, y0 + bh / 2, MUTED)
    x = x0 + (cols - 1) * (bw + gapx) + bw / 2
    arrow(d, x, y0 + bh, x, y0 + bh + gapy - 6, MUTED)
    for i in range(3):
        xr = x0 + (cols - 1 - i) * (bw + gapx)
        arrow(d, xr - 4, y0 + bh + gapy + bh / 2, xr - gapx + 4, y0 + bh + gapy + bh / 2, MUTED)
    d.text((x0 * SCALE, 18 * SCALE), "① 检查与评价（社区处 / 物业）", font=f(11, True), fill="#1d4ed8")
    d.text(((x0 + 10) * SCALE, (y0 + bh + gapy - 26) * SCALE), "② 整改与闭环（物业处置 → 发起人确认）",
           font=f(11, True), fill="#15803d")
    img.save(os.path.join(OUT, "flow.png"))


# ═════════════ 图2-2 工单状态机 ═════════════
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
    d.line([xs[1] * SCALE, (y0 + bh + 4) * SCALE, xs[1] * SCALE, (y0 + bh + 46) * SCALE],
           fill="#f59e0b", width=2 * SCALE)
    d.line([xs[1] * SCALE, (y0 + bh + 46) * SCALE, (xs[0] + bw / 2) * SCALE, (y0 + bh + 46) * SCALE],
           fill="#f59e0b", width=2 * SCALE)
    arrow(d, xs[0] + bw / 2, y0 + bh + 46, xs[0] + bw / 2, y0 + bh + 4, "#f59e0b")
    d.text(((xs[0] + bw / 2 + 6) * SCALE, (y0 + bh + 30) * SCALE), "转办 / 退回", font=f(9.5),
           fill="#b45309", anchor="lm")
    d.text((26 * SCALE, 30 * SCALE), "9 个动作：CREATE / ASSIGN / START / REPLY / TRANSFER / RETURN / CONFIRM / ARCHIVE / COMMENT",
           font=f(10, True), fill=INK)
    d.text((26 * SCALE, 50 * SCALE), "每个动作在状态机内声明「可执行角色 + 前置状态 + 是否要求整改照片」",
           font=f(9.5), fill=MUTED)
    d.text((26 * SCALE, 240 * SCALE), "闭环后不可回退：已归档工单只读，只能追加说明，保证考核数据不被改写",
           font=f(9.5), fill=MUTED)
    img.save(os.path.join(OUT, "state.png"))


if __name__ == "__main__":
    fig_rsc()
    fig_state()
    fig_perm_flow()
    fig_toolchain()
    fig_arch()
    fig_modules()
    fig_er()
    fig_single_source()
    fig_flow()
    fig_photo()
    fig_upload()
    fig_guard()
    fig_mp_pages()
    fig_dual()
    fig_tree()
    fig_coverage()
    print("图片已生成：", sorted(os.listdir(OUT)))
