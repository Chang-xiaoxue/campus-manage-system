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

export default async function RepairPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = parseListQuery(sp, { pageSize: 20 });

  const vis = ticketVisibleWhere(user);
  const typeCond = { type: "REPAIR" } as const;

  const filter: Prisma.TicketWhereInput = {
    AND: [vis, typeCond, ticketFilterWhere({ ...q, type: undefined })],
  };

  const [tickets, total, pending, doing, done, zones] = await Promise.all([
    prisma.ticket.findMany({
      where: filter,
      ...pageSlice(q),
      orderBy: sortToOrderBy(q.sort),
      include: { zone: true, assignee: true },
    }),
    prisma.ticket.count({ where: filter }),
    prisma.ticket.count({ where: { AND: [vis, typeCond, { status: "PENDING" }] } }),
    prisma.ticket.count({
      where: { AND: [vis, typeCond, { status: { in: ["ASSIGNED", "PROCESSING"] } }] },
    }),
    prisma.ticket.count({
      where: { AND: [vis, typeCond, { status: { in: ["DONE", "ARCHIVED"] } }] },
    }),
    prisma.zone.findMany({
      include: { building: true },
      orderBy: [{ building: { orderNo: "asc" } }, { name: "asc" }],
    }),
  ]);

  const canCreate = ["STAFF", "PROPERTY", "COMMUNITY"].includes(user.role);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">维修报修</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            室内零星维修由物业承接，室外公共部分转社区处办理；全程记录所处环节与结算状态
          </p>
        </div>
        {canCreate && (
          <TicketCreate
            type="REPAIR"
            trigger="发起报修"
            zones={zones
              .filter((z) => z.active)
              .map((z) => ({
                id: z.id,
                name: z.name,
                buildingName: z.building.name,
              }))}
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <Stat label="待受理" value={pending} unit="件" tone={pending > 0 ? "warning" : "default"} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Stat label="处置中" value={doing} unit="件" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Stat label="已完成" value={done} unit="件" tone="success" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Stat label="报修总量" value={pending + doing + done} unit="件" />
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>
              报修记录
              <span className="ml-2 text-xs font-normal text-slate-400">共 {total} 条</span>
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              环节：报修 → 承修 → 维修中 → 维修完成 → 用户反馈 → 结算
            </p>
          </div>
        </CardHeader>

        <FilterBar
          action="/repair"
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
          exportHref={withQuery("/api/export/repair", q)}
        />

        <CardContent className="p-0">
          <TicketTable tickets={tickets.map(toMini)} emptyText="暂无报修记录" />
        </CardContent>

        <Pagination
          page={q.page}
          total={total}
          pageSize={q.pageSize}
          hrefForPage={(p) => withQuery("/repair", q, { page: p })}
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
