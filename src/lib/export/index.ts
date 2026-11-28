import { prisma } from "@/lib/db";
import { ticketVisibleWhere, inspectVisibleWhere, type UserLike } from "@/lib/access";
import { ticketFilterWhere, inspectFilterWhere, workLogFilterWhere } from "@/lib/filters";
import type { ListQuery } from "@/lib/query";
import { maskPhone } from "@/lib/csv";
import {
  PRIORITY_LABEL,
  STATUS_LABEL,
  TICKET_TYPE_LABEL,
  LEVEL_LABEL,
  type Level,
  type Priority,
  type TicketStatus,
  type TicketType,
} from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";

/**
 * 导出注册表：每种导出自己负责取数，路由只做胶水。
 * 权限一律复用 lib/access.ts 的可见性 where —— 导出不能比页面看得更多。
 */

export const EXPORT_MAX = 5000;

export type Cell = string | number | null | undefined;

export interface ExportDef {
  /** 文件名前缀，最终形如 工单_20261128_128条.csv */
  name: string;
  headers: string[];
  load: (user: UserLike, q: ListQuery) => Promise<Cell[][]>;
}

const ticketHeaders = [
  "工单编号",
  "类型",
  "标题",
  "位置",
  "状态",
  "优先级",
  "发起人",
  "发起人手机",
  "责任人",
  "创建时间",
  "处理时限",
  "关闭时间",
];

function ticketRows(
  list: Array<{
    code: string;
    type: string;
    title: string;
    location: string | null;
    zone: { name: string } | null;
    status: string;
    priority: string;
    creator: { name: string; phone: string };
    assignee: { name: string } | null;
    createdAt: Date;
    dueAt: Date | null;
    closedAt: Date | null;
  }>
): Cell[][] {
  return list.map((t) => [
    t.code,
    TICKET_TYPE_LABEL[t.type as TicketType] ?? t.type,
    t.title,
    t.zone?.name ?? t.location ?? "",
    STATUS_LABEL[t.status as TicketStatus] ?? t.status,
    PRIORITY_LABEL[t.priority as Priority] ?? t.priority,
    t.creator.name,
    maskPhone(t.creator.phone),
    t.assignee?.name ?? "待派单",
    fmtDateTime(t.createdAt),
    t.dueAt ? fmtDateTime(t.dueAt) : "",
    t.closedAt ? fmtDateTime(t.closedAt) : "",
  ]);
}

/** 生成某一类工单的导出定义（报修/投诉/安全只是固定了 type） */
function ticketExport(name: string, fixedType?: string): ExportDef {
  return {
    name,
    headers: ticketHeaders,
    async load(user, q) {
      const list = await prisma.ticket.findMany({
        where: {
          AND: [
            ticketVisibleWhere(user),
            ticketFilterWhere(q),
            fixedType ? { type: fixedType } : {},
          ],
        },
        include: {
          zone: { select: { name: true } },
          creator: { select: { name: true, phone: true } },
          assignee: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: EXPORT_MAX,
      });
      return ticketRows(list);
    },
  };
}

export const EXPORTS: Record<string, ExportDef> = {
  ticket: ticketExport("工单"),
  repair: ticketExport("维修报修", "REPAIR"),
  complaint: ticketExport("投诉建议", "COMPLAINT"),
  safety: ticketExport("安全隐患", "SAFETY"),

  inspection: {
    name: "检查评价",
    headers: [
      "片区",
      "检查人",
      "开始时间",
      "提交时间",
      "总分",
      "等级",
      "状态",
      "整改单数",
      "备注",
    ],
    async load(user, q) {
      const list = await prisma.inspect.findMany({
        where: { AND: [inspectVisibleWhere(user), inspectFilterWhere(q)] },
        include: {
          zone: { select: { name: true } },
          inspector: { select: { name: true } },
          _count: { select: { issues: true } },
        },
        orderBy: { startedAt: "desc" },
        take: EXPORT_MAX,
      });
      return list.map((i) => [
        i.zone.name,
        i.inspector.name,
        fmtDateTime(i.startedAt),
        i.submittedAt ? fmtDateTime(i.submittedAt) : "",
        i.status === "DRAFT" ? "" : i.totalScore.toFixed(1),
        i.level ? (LEVEL_LABEL[i.level as Level] ?? i.level) : "",
        i.status === "DRAFT" ? "待提交" : i.status === "REVIEWED" ? "已复核" : "已提交",
        i._count.issues,
        i.remark ?? "",
      ]);
    },
  },

  worklog: {
    name: "日常工作",
    headers: ["日期", "类别", "内容", "登记人"],
    async load(user, q) {
      if (!["PROPERTY", "COMMUNITY"].includes(String(user.role))) return [];
      const list = await prisma.workLog.findMany({
        where: workLogFilterWhere(q),
        include: { user: { select: { name: true } } },
        orderBy: { occurredAt: "desc" },
        take: EXPORT_MAX,
      });
      return list.map((l) => [l.occurredAt.toISOString().slice(0, 10), l.category, l.content, l.user.name]);
    },
  },
};

export function isExportType(t: string): boolean {
  return Object.prototype.hasOwnProperty.call(EXPORTS, t);
}
