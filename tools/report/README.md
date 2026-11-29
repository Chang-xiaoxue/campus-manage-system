# 设计报告生成工具

用代码生成 `docs/校园数智化管理平台-设计报告.docx`。改报告不用手改 Word：改脚本里的文字、
重新生成，样式、自动编号、页眉、图表位置都由脚本保证一致。

> **为什么是 Python**：`.docx` 本质是 zip + XML，`python-docx` 能把某个段落/run 的格式
> 复制出来再套到新段落上——"沿用学院模板的样式但换内容"正需要这个能力。
> 项目的应用代码仍是 TypeScript，两者互不依赖，删掉本目录也不影响系统运行。

## 文件说明

| 文件 | 作用 |
|---|---|
| `report_lib.py` | 排版层：打开模板、抓取样式、替换封面、提供 `h1/h2/para/table/code/figure` |
| `build_report.py` | 内容层：全文约 1.1 万字、9 张表、4 张图、5 段代码的调用都在这 |
| `make_figs.py` | 画 3 张示意图（整改闭环 / 分层架构 / 状态机），输出到 `figs/` |
| `clean_docx.py` | 裁掉模板里未被引用的残留图片，并自检 rels 一致性 |
| `inspect_outline.py` | 查看任意 docx 的段落结构与样式（摸模板用） |
| `inspect_styles.py` | 查看默认字体、标题样式、编号设置 |
| `inspect_cover.py` | 查看封面每个 run 的字体字号，便于精确复刻 |
| `figs/` | 3 张图，**已入库**；改了图要一起提交 |

## 环境准备

需要 Python 3.9 或以上。

```bash
# 装到本目录的 pylibs，不往系统 Python 目录写东西
python -m pip install --target tools/report/pylibs -r tools/report/requirements.txt
```

脚本会优先从 `tools/report/pylibs` 找 `python-docx`，找不到再退回系统环境。

## 生成报告

```bash
# 1) 重画示意图（只在图的内容变了时需要）
python tools/report/make_figs.py

# 2) 生成 docx
python tools/report/build_report.py

# 3) 清理模板残留图片（生成后必做）
python tools/report/clean_docx.py
```

也可以用 npm 别名（内部就是上面两条命令）：

```bash
npm run report         # 生成 + 清理
npm run report:figs    # 只重画图
```

产物：`docs/校园数智化管理平台-设计报告.docx`

## 改封面

封面字段在 `report_lib.py` 的 `for par in doc.paragraphs[:16]:` 循环里，
`set_line(par, "值")` 的第二个参数就是填在下划线上的内容。

| 想改什么 | 改哪里 |
|---|---|
| 课程名 | 循环上方 `t.replace("Internet协议原理与设计", "Web 应用系统开发")`；页眉那段还有一处同样的替换 |
| 设计题目 | `set_line(par, "校园数智化管理平台的设计与实现")` |
| 学院 / 专业 | `set_line(par, "       计算机科学学院       ")` 等 |
| 学号 / 姓名 / 指导教师 | `set_line(par, "                     ")`，把空格换成自己的信息 |
| 日期 | `runs[0].text = "2026 年 11 月"` |

改完重新生成即可，字号、下划线、对齐都不受影响。

## 改正文

`build_report.py` 从头到尾都是调用，读起来直观：

```python
h1("研究背景和目的")          # 一级标题（Word 里自动编号为「1.」）
h2("研究背景")                # 二级标题（自动编号为「1.1.」）
para("正文段落……")            # 正文，首行缩进
code("const x = 1;")          # 等宽字体代码块
table("表 4-1 角色职责", ["角色", "职责"], [["物业", "执行"]], widths=[3, 11])
figure("figs/arch.png", "图 4-1 分层架构")
```

- **加一章**：在文件末尾按同样顺序追加 `h1(...)` / `h2(...)` / `para(...)`
- **表格列宽**：`widths` 单位 cm，合计超过 14.4cm（正文宽度）会自动等比压缩
- **图片路径**：相对 `tools/report/`，放到 `figs/` 下最省事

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

## 注意事项

- **生成前先关掉 Word**：脚本最后用 `os.replace` 原子替换，文件被占用会报错（但原文件不会损坏）
- 模板的一级标题样式名是英文 `Heading 1`、二级是中文 `标题2`，脚本两者都认；**不要按固定下标取样式**（原模板在 body 第 19 个元素、自举时在第 16 个，会错位）
- 生成后务必跑 `clean_docx.py`，否则模板自带的未引用图片会留在包里
- **一致性基准**：生成后应为 15 页 / 9566 字 / 198 段 / 9 表 / 4 图。数字对不上说明模板或内容被改过，值得查一眼
