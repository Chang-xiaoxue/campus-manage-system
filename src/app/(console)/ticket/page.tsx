import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ticketVisibleWhere } from "@/lib/access";
import { ticketFilterWhere } from "@/lib/filters";
import {
  pageSlice,
  parseListQuery,
  sortToOrderBy,
  withQuery,
  PRIORITY_ORDER,
  type ListQuery,
} from "@/lib/query";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/ui/toolbar";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  Table,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import {
  PRIORITY_LABEL,
  STATUS_LABEL,
  STATUS_STYLE,
  TICKET_TYPE_LABEL,
  type Priority,
  type TicketStatus,
  type TicketType,
} from "@/lib/constants";
import { fmtDateTime, fromNow, isOverdue } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_TABS = [
  { key: "", label: "全部" },
  { key: "PENDING", label: "待受理" },
  { key: "ASSIGNED", label: "已派单" },
  { key: "PROCESSING", label: "处置中" },
  { key: "CONFIRMING", label: "待确认" },
  { key: "DONE", label: "已完成" },
  { key: "ARCHIVED", label: "已归档" },
];

const TYPE_TABS = [
  { key: "", label: "全部类型" },
  { key: "INSPECT_ISSUE", label: "检查发现" },
  { key: "REPAIR", label: "维修报修" },
  { key: "COMPLAINT", label: "投诉建议" },
  { key: "SAFETY", label: "安全隐患" },
];

export default async function TicketListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = parseListQuery(sp, { pageSize: 20 });

  const visibility = ticketVisibleWhere(user);
  const mineCond: Prisma.TicketWhereInput = q.mine
    ? {
        OR:
          user.role === "PROPERTY"
            ? [{ assigneeId: user.id }]
            : [{ creatorId: user.id }],
      }
    : {};

  // count / findMany 共用同一个 filter；页签去掉 status 保留其余条件
  const filter: Prisma.TicketWhereInput = {
    AND: [visibility, mineCond, ticketFilterWhere(q)],
  };
  const tabFilter: Prisma.TicketWhereInput = {
    AND: [visibility, mineCond, ticketFilterWhere({ ...q, status: undefined })],
  };

  const [rows, total, counts, zones] = await Promise.all([
    prisma.ticket.findMany({
      where: filter,
      ...pageSlice(q),
      orderBy: sortToOrderBy(q.sort),
      include: { zone: true, assignee: true, creator: true },
    }),
    prisma.ticket.count({ where: filter }),
    prisma.ticket.groupBy({ by: ["status"], where: tabFilter, _count: { _all: true } }),
    prisma.zone.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // 优先级排序在单页内做（SQLite 字典序不等于业务序）
  const tickets =
    q.sort === "priority"
      ? [...rows].sort(
          (a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9)
        )
      : rows;

  const countMap = Object.fromEntries(counts.map((c) => [c.status, c._count._all]));
  const allCount = Object.values(countMap).reduce((a, b) => a + b, 0);

  const href = (patch: Partial<ListQuery>) => withQuery("/ticket", q, patch);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">工单中心</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            检查发现问题、维修报修、投诉建议、安全隐患共用同一套流转引擎
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Link
            href={href({ mine: q.mine ? undefined : true, page: 1 })}
            className={
              q.mine
                ? "rounded-lg bg-brand-600 px-3 py-1.5 text-white"
                : "rounded-lg bg-white px-3 py-1.5 text-slate-600 ring-1 ring-slate-200"
            }
          >
            只看与我相关
          </Link>
        </div>
      </div>

      {/* 状态标签 */}
      <div className="flex flex-wrap gap-1.5">
        {STATUS_TABS.map((t) => {
          const active = (q.status ?? "") === t.key;
          const n = t.key ? countMap[t.key] ?? 0 : allCount;
          return (
            <Link
              key={t.key}
              href={href({ status: t.key || undefined, page: 1 })}
              className={
                active
                  ? "rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-white"
                  : "rounded-lg bg-white px-3 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }
            >
              {t.label}
              <span className={active ? "ml-1.5 text-white/60" : "ml-1.5 text-slate-400"}>{n}</span>
            </Link>
          );
        })}
      </div>

      {/* 类型筛选 */}
      <div className="flex flex-wrap gap-1.5">
        {TYPE_TABS.map((t) => {
          const active = (q.type ?? "") === t.key;
          return (
            <Link
              key={t.key}
              href={href({ type: t.key || undefined, page: 1 })}
              className={
                active
                  ? "rounded-md bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700 ring-1 ring-brand-200"
                  : "rounded-md bg-white px-2.5 py-1 text-[11px] text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50"
              }
            >
              {t.label}
            </Link>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>
            工单列表
            <span className="ml-2 text-xs font-normal text-slate-400">
              共 {total} 条
              {q.sort === "priority" && " · 按优先级（当前页内）"}
            </span>
          </CardTitle>
        </CardHeader>

        <FilterBar
          action="/ticket"
          q={q.q}
          qPlaceholder="搜索编号 / 标题 / 描述 / 位置"
          hidden={{
            status: q.status,
            type: q.type,
            mine: q.mine ? "1" : undefined,
            sort: q.sort !== "new" ? q.sort : undefined,
          }}
          selects={[
            {
              name: "zoneId",
              value: q.zoneId,
              options: [
                { value: "", label: "全部片区" },
                ...zones.map((z) => ({ value: z.id, label: z.name })),
              ],
            },
            {
              name: "sort",
              value: q.sort,
              options: [
                { value: "new", label: "最新优先" },
                { value: "old", label: "最早优先" },
                { value: "due", label: "时限最近" },
                { value: "priority", label: "优先级高" },
              ],
            },
          ]}
          from={q.from}
          to={q.to}
          exportHref={withQuery("/api/export/ticket", q)}
        />

        <CardContent className="p-0">
          {tickets.length === 0 ? (
            <Empty
              title="没有符合条件的工单"
              desc="试试清空关键字，或切换状态与类型筛选"
            />
          ) : (
            <TableWrap>
              <Table>
                <thead>
                  <tr>
                    <Th>工单</Th>
                    <Th>类型</Th>
                    <Th>所属片区</Th>
                    <Th>状态</Th>
                    <Th>优先级</Th>
                    <Th>责任人</Th>
                    <Th>时限</Th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => {
                    const late =
                      t.status !== "DONE" && t.status !== "ARCHIVED" && isOverdue(t.dueAt);
                    return (
                      <tr key={t.id} className="transition hover:bg-slate-50/70">
                        <Td>
                          <Link href={`/ticket/${t.id}`} className="block max-w-[300px]">
                            <span className="block truncate text-[13px] font-medium text-slate-900 hover:text-brand-700">
                              {t.title}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-slate-400">
                              {t.code} · {fmtDateTime(t.createdAt)}
                            </span>
                          </Link>
                        </Td>
                        <Td className="whitespace-nowrap text-xs">
                          {TICKET_TYPE_LABEL[t.type as TicketType]}
                        </Td>
                        <Td className="whitespace-nowrap text-xs text-slate-500">
                          {t.zone?.name ?? t.location ?? "—"}
                        </Td>
                        <Td>
                          <Badge className={STATUS_STYLE[t.status as TicketStatus]}>
                            {STATUS_LABEL[t.status as TicketStatus]}
                          </Badge>
                        </Td>
                        <Td>
                          <span className="text-[11px] text-slate-500">
                            {PRIORITY_LABEL[t.priority as Priority]}
                          </span>
                        </Td>
                        <Td className="whitespace-nowrap text-xs text-slate-500">
                          {t.assignee?.name ?? "待派单"}
                        </Td>
                        <Td className="whitespace-nowrap">
                          <span className={late ? "text-xs text-red-600" : "text-xs text-slate-500"}>
                            {late && "超时 "}
                            {fromNow(t.dueAt ?? t.createdAt)}
                          </span>
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </TableWrap>
          )}
        </CardContent>

        <Pagination
          page={q.page}
          total={total}
          pageSize={q.pageSize}
          hrefForPage={(p) => withQuery("/ticket", q, { page: p })}
        />
      </Card>
    </div>
  );
}
