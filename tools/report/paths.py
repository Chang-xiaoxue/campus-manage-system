# -*- coding: utf-8 -*-
"""报告流水线的路径定义，全仓库唯一一份。

build_report / clean_docx / check_report / make_figs 都从这里取路径。此前每个脚本
各写一份 "docs/xxx.docx" 默认值，改文件名时必须四处同步；漏改一处不会有任何报错，
脚本会安静地去处理另一份文件（历史故障：clean_docx 清理了旧的《设计报告》，
新生成的《课程设计报告》里 69 张模板残留图原封不动，文件仍是 18MB）。

约定：改输出文件名只改本文件的 DOCX_NAME。
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

DOCX_NAME = "校园数智化管理平台-课程设计报告.docx"

# 允许用 REPORT_OUT 指向别处（临时对比稿、导出到桌面等）
OUT = os.path.abspath(
    os.environ.get("REPORT_OUT") or os.path.join(ROOT, "docs", DOCX_NAME)
)
FIGS = os.path.join(HERE, "figs")


def require_out():
    """取输出文档路径；不存在就直接报错，不做静默兜底。

    清理和自检这类"后置步骤"最怕的失败方式是安静地跑完并打印成功，
    所以这里连"文件不存在"都要中断流水线，并说清是哪个路径、该怎么生成。
    """
    if not os.path.isfile(OUT):
        raise SystemExit(
            "找不到要处理的文档：\n  %s\n"
            "先执行 npm run report（或 python tools/report/build_report.py）生成；\n"
            "如需处理别处的文件，用 REPORT_OUT=<绝对路径> 覆盖。" % OUT
        )
    return OUT
