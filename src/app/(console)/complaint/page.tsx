import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ticketVisibleWhere } from "@/lib/access";
import { ticketFilterWhere } from "@/lib/filters";
import { pageSlice, parseListQuery, sortToOrderBy, withQuery } from "@/lib/query";
import { TicketTable } from "@/components/biz/ticket-table";
import { TicketCreate } from "@/components/biz/ticket-create";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/ui/toolbar";
import { Card, CardContent, CardHeader, CardTitle, Stat } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function ComplaintPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = parseListQuery(sp, { pageSize: 20 });

  const vis = ticketVisibleWhere(user);
  const typeCond = { type: "COMPLAINT" } as const;

  const filter: Prisma.TicketWhereInput = {
    AND: [vis, typeCond, ticketFilterWhere({ ...q, type: undefined })],
  };

  const [tickets, total, open, rated, avgAgg, zones] = await Promise.all([
    prisma.ticket.findMany({
      where: filter,
      ...pageSlice(q),
      orderBy: sortToOrderBy(q.sort),
      include: { zone: true, assignee: true, feedback: true },
    }),
    prisma.ticket.count({ where: filter }),
    prisma.ticket.count({
      where: { AND: [vis, typeCond, { status: { notIn: ["DONE", "ARCHIVED"] } }] },
    }),
    prisma.ticket.count({
      where: { AND: [vis, typeCond, { feedback: { isNot: null } }] },
    }),
    prisma.feedback.aggregate({
      where: { ticket: { AND: [vis, typeCond] } },
      _avg: { rating: true },
    }),
    prisma.zone.findMany({
      include: { building: true },
      orderBy: [{ building: { orderNo: "asc" } }, { name: "asc" }],
    }),
  ]);

  const avg = avgAgg._avg.rating ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">投诉建议</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            教职工与学生提交的意见自动流转至物业，超出职责范围的转交社区处，处理结果须由原提出人评价
          </p>
        </div>
        <TicketCreate
          type="COMPLAINT"
          trigger="提交意见"
          zones={zones
            .filter((z) => z.active)
            .map((z) => ({
              id: z.id,
              name: z.name,
              buildingName: z.building.name,
            }))}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <Stat label="未闭环" value={open} unit="件" tone={open > 0 ? "warning" : "default"} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Stat label="已评价" value={rated} unit="件" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Stat
              label="平均满意度"
              value={avg ? avg.toFixed(1) : "—"}
              unit="分"
              tone="success"
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Stat label="反馈总量" value={total} unit="件" />
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>
              反馈记录
              <span className="ml-2 text-xs font-normal text-slate-400">共 {total} 条</span>
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              流转路径：提交 → 物业受理 → 处置或转办 → 回复 → 提出人评价
            </p>
          </div>
        </CardHeader>

        <FilterBar
          action="/complaint"
          q={q.q}
          qPlaceholder="搜索编号 / 标题 / 位置"
          selects={[
            {
              name: "zoneId",
              value: q.zoneId,
              options: [
                { value: "", label: "全部片区" },
                ...zones.map((z) => ({ value: z.id, label: z.name })),
              ],
            },
          ]}
          from={q.from}
          to={q.to}
          exportHref={withQuery("/api/export/complaint", q)}
        />

        <CardContent className="p-0">
          <TicketTable tickets={tickets.map(toMini)} emptyText="暂无投诉建议" />
        </CardContent>

        <Pagination
          page={q.page}
          total={total}
          pageSize={q.pageSize}
          hrefForPage={(p) => withQuery("/complaint", q, { page: p })}
        />
      </Card>
    </div>
  );
}

function toMini(t: {
  id: string;
  code: string;
  title: string;
  status: string;
  priority: string;
  location: string | null;
  createdAt: Date;
  dueAt: Date | null;
  zone: { name: string } | null;
  assignee: { name: string } | null;
}) {
  return {
    id: t.id,
    code: t.code,
    title: t.title,
    status: t.status,
    priority: t.priority,
    location: t.location,
    createdAt: t.createdAt,
    dueAt: t.dueAt,
    zoneName: t.zone?.name ?? null,
    assigneeName: t.assignee?.name ?? null,
  };
}
