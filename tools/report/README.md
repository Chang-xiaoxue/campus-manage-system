# 课程设计报告生成工具

用代码生成 `docs/校园数智化管理平台-课程设计报告.docx`。改报告不用手改 Word：改脚本里的文字、
重新生成，样式、自动编号、页眉、图表位置都由脚本保证一致。

> **为什么是 Python**：`.docx` 本质是 zip + XML，`python-docx` 能把某个段落/run 的格式
> 复制出来再套到新段落上——"沿用学院模板的样式但换内容"正需要这个能力。
> 项目的应用代码仍是 TypeScript，两者互不依赖，删掉本目录也不影响系统运行。

## 文件说明

| 文件 | 作用 |
|---|---|
| `paths.py` | **路径唯一真源**：输出文件名、`figs/`、仓库根都在这里；改文件名只改 `DOCX_NAME` |
| `report_lib.py` | 排版层：打开模板、抓取样式、替换封面、提供 `h1/h2/para/table/code/figure` |
| `build_report.py` | 内容层：约 2 万字、16 张表、25 张图、5 段代码的调用都在这 |
| `make_figs.py` | 画全部示意图（架构 / 状态机 / 权限 / 上传 / 双端 / 覆盖率等），输出到 `figs/` |
| `clean_docx.py` | 裁掉模板里未被引用的残留图片，并自检 rels 一致性 |
| `check_report.py` | 自检图表编号：是否连续、编号是否重复、正文引用与题注是否对得上 |
| `inspect_outline.py` | 查看任意 docx 的段落结构与样式（摸模板用） |
| `inspect_styles.py` | 查看默认字体、标题样式、编号设置 |
| `inspect_cover.py` | 查看封面每个 run 的字体字号，便于精确复刻 |
| `cover.env` | 封面个人信息（学号/姓名等），**不入库**，模板见下方 |
| `figs/` | 全部配图，**已入库**；改了图要一起提交 |

`figs/` 里有两类图，来路不同：

- **示意图**（`arch.png`、`state.png`、`er.png` 等）：由 `make_figs.py` 用 Pillow 画，改内容就改脚本重跑。
- **界面截图**（`ui-*.png`）：是系统真跑起来之后的实拍，不是画出来的。Web 端用无头 Chrome 走 DevTools 协议登录后逐页抓取（1280×900，2 倍像素）；
  小程序端没有开发者工具时，把 `WXML` 按页面 data 展开成 HTML、直接套用工程里的 `app.wxss` 与页面样式（`rpx` 换算成 `px`）再截图，
  所以尺寸、颜色、文案与真机一致。**界面改动后这 10 张要重新抓**，否则报告里的截图会和代码对不上。

## 环境准备

需要 Python 3.9 或以上。

```bash
# 装到本目录的 pylibs，不往系统 Python 目录写东西
python -m pip install --target tools/report/pylibs -r tools/report/requirements.txt
```

脚本会优先从 `tools/report/pylibs` 找依赖，找不到再退回系统环境。

## 生成报告

```bash
# 1) 重画示意图（只在图的内容变了时需要）
python tools/report/make_figs.py

# 2) 生成 docx
python tools/report/build_report.py

# 3) 清理模板残留图片（生成后必做）
python tools/report/clean_docx.py

# 4) 自检图表编号与引用
python tools/report/check_report.py
```

也可以用 npm 别名（内部就是上面几条命令）：

```bash
npm run report         # 生成 + 清理 + 自检
npm run report:figs    # 只重画图
```

产物：`docs/校园数智化管理平台-课程设计报告.docx`

## 改封面

封面信息从 `cover.env` 读入（键值对，支持中文，`#` 开头是注释），**这个文件已 gitignore**，
学号姓名不会进公开仓库。复制一份改名即可：

```bash
cp tools/report/cover.env.example tools/report/cover.env
```

| 变量 | 含义 |
|---|---|
| `REPORT_COURSE` | 课程名，同时写进封面与页眉 |
| `REPORT_TITLE` | 设计题目 |
| `REPORT_COLLEGE` / `REPORT_MAJOR` | 学院 / 专业（前后的空格用于对齐下划线长度） |
| `REPORT_SID` / `REPORT_NAME` / `REPORT_TEACHER` | 学号 / 姓名 / 指导教师 |
| `REPORT_DATE` | 封面日期 |

不想维护文件时，直接用同名环境变量也能覆盖（环境变量优先）。

## 改正文

`build_report.py` 从头到尾都是调用，读起来直观：

```python
h1("研究背景和目的")          # 一级标题（Word 里自动编号为「1」）
h2("研究背景")                # 二级标题（自动编号为「1.1」）
para("正文段落……")            # 正文，首行缩进
code("const x = 1;")          # 等宽字体代码块
table("表4-1  角色职责", ["角色", "职责"], [["物业", "执行"]], widths=[3, 11])
figure("arch.png", "图4-1  分层架构")
```

- **加一章**：在文件末尾按同样顺序追加 `h1(...)` / `h2(...)` / `para(...)`
- **表格列宽**：`widths` 单位 cm，合计超过 14.4cm（正文宽度）会自动等比压缩
- **图片路径**：相对 `figs/`，题注格式为「图4-1␣␣说明」，两个空格分隔编号与说明
- **图表编号**：手工维护，但 `check_report.py` 会校验连续性与引用，跑一遍就知道有没有错

## 模板与输出

模板按三级优先级查找（`report_lib.py` 顶部）：

1. 环境变量 `REPORT_TEMPLATE` 指定的 docx
2. 本机保留的学院模板原件（`D:/wechat/...`）
3. **仓库里已生成的报告自身** —— 它保留了同一套样式与自动编号，可以自举

所以换电脑、重新克隆也能直接跑；想换回原始学院模板就指定路径：

```bash
set REPORT_TEMPLATE=D:\path\to\模板.docx
python tools/report/build_report.py
```

输出路径可用 `REPORT_OUT` 覆盖，适合先导到临时文件核对、不影响正式稿：

```bash
set REPORT_OUT=tools\report\_test.docx
python tools/report/build_report.py
```

**路径只写在 `paths.py` 一处**。改报告文件名时只改它的 `DOCX_NAME`，其余脚本自动跟随；
`clean_docx.py` 拿到路径后先确认文件存在，不存在直接退出码 1 并打印路径——
不会出现「清理的是另一份文件、却打印成功」这种静默错误（历史故障：改名后清理脚本
仍在处理旧的《设计报告》，新报告里 69 张模板残留图原封不动，文件 19MB）。

## 注意事项

- **生成前先关掉 Word**：脚本最后用 `os.replace` 原子替换，文件被占用会报错（但原文件不会损坏）
- 模板的一级标题样式名是英文 `Heading 1`、二级是中文 `标题2`，脚本两者都认；**不要按固定下标取样式**（原模板在 body 第 19 个元素、自举时在第 16 个，会错位）
- 生成后务必跑 `clean_docx.py`，否则模板自带的未引用图片会留在包里（19 MB → 1.3 MB）
- **一致性基准**：生成后应为 25 图 / 16 表 / 约 2 万字 / 约 39 页（按版面几何估算）。
  数字对不上说明模板或内容被改过，值得查一眼
- 页数只能估算：本机 Word 的 COM 自动化被安全策略拦着，脚本按文本行数、图高与表格行数折算
