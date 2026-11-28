import Link from "next/link";
import { ArrowUpRight, Clock, Inbox, Star, TriangleAlert } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  Stat,
  Table,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import {
  LEVEL_COLOR,
  LEVEL_LABEL,
  PRIORITY_LABEL,
  STATUS_LABEL,
  STATUS_STYLE,
  TICKET_TYPE_LABEL,
  type Level,
  type Priority,
  type TicketStatus,
  type TicketType,
  ROLE_SHORT,
} from "@/lib/constants";
import { fmtDateTime, fromNow, isOverdue } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const denied = sp.denied === "1";
  const now = new Date();

  // 我的待办口径：师生看自己发起的，物业看派给自己的，社区处/领导看全部未闭环
  const myWhere =
    user.role === "STAFF"
      ? { creatorId: user.id }
      : user.role === "PROPERTY"
        ? { assigneeId: user.id }
        : {};

  const [myOpen, monthNew, overdue, avgFeedback, myTickets, inspections] = await Promise.all([
    prisma.ticket.count({
      where: { ...myWhere, status: { notIn: ["DONE", "ARCHIVED"] } },
    }),
    prisma.ticket.count({
      where: { createdAt: { gte: new Date(now.getFullYear(), now.getMonth(), 1) } },
    }),
    prisma.ticket.count({
      where: {
        ...myWhere,
        status: { notIn: ["DONE", "ARCHIVED"] },
        dueAt: { lt: now },
      },
    }),
    prisma.feedback.aggregate({ _avg: { rating: true }, _count: true }),
    prisma.ticket.findMany({
      where: { ...myWhere, status: { notIn: ["ARCHIVED"] } },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      take: 7,
      include: { zone: true, assignee: true },
    }),
    prisma.inspect.findMany({
      where: { status: { in: ["SUBMITTED", "REVIEWED"] }, submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      include: { zone: true },
    }),
  ]);

  // 每个片区取最新一次检查
  const latestByZone = new Map<string, (typeof inspections)[number]>();
  for (const ins of inspections) {
    if (!latestByZone.has(ins.zoneId)) latestByZone.set(ins.zoneId, ins);
  }
  const latest = Array.from(latestByZone.values());

  const levelCount: Record<Level, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const l of latest) if (l.level) levelCount[l.level as Level]++;

  const worst = [...latest]
    .sort((a, b) => (a.totalScore ?? 0) - (b.totalScore ?? 0))
    .slice(0, 3);

  const hour = now.getHours();
  const greet = hour < 6 ? "夜深了" : hour < 12 ? "上午好" : hour < 18 ? "下午好" : "晚上好";

  return (
    <div className="space-y-5">
      {denied && (
        <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-100">
          当前角色无权访问该页面，已返回工作台。如需开通权限，请联系社区处管理员。
        </p>
      )}
      {/* 页头 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {greet}，{user.name}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {ROLE_SHORT[user.role as keyof typeof ROLE_SHORT]} · {user.dept?.name ?? "—"} ·{" "}
            {fmtDateTime(now)}
          </p>
        </div>
        <Link
          href="/zone-map"
          className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50"
        >
          查看四色分片图
          <ArrowUpRight size={13} />
        </Link>
      </div>

      {/* KPI */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-500">
              <Inbox size={13} /> 待我处理
            </div>
            <Stat label="" value={myOpen} unit="件" hint="未闭环工单" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-500">
              <ArrowUpRight size={13} /> 本月新增
            </div>
            <Stat label="" value={monthNew} unit="件" hint="含检查生成与主动上报" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-500">
              <Clock size={13} /> 超时未闭环
            </div>
            <Stat
              label=""
              value={overdue}
              unit="件"
              hint={overdue > 0 ? "需重点督办" : "暂未超时"}
              tone={overdue > 0 ? "danger" : "success"}
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-500">
              <Star size={13} /> 处理满意度
            </div>
            <Stat
              label=""
              value={avgFeedback._avg.rating ? avgFeedback._avg.rating.toFixed(1) : "—"}
              unit="分"
              hint={`${avgFeedback._count} 条评价`}
              tone="success"
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* 待办列表 */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>待办工单</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">按优先级与时间排序，点击查看详情</p>
            </div>
            <Link href="/ticket" className="text-xs text-brand-600 hover:underline">
              全部工单
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {myTickets.length === 0 ? (
              <Empty title="暂无待办" desc="当前没有需要你处理的工单" />
            ) : (
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <Th>工单</Th>
                      <Th>类型</Th>
                      <Th>状态</Th>
                      <Th>责任人</Th>
                      <Th>时限</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {myTickets.map((t) => {
                      const late = t.status !== "DONE" && isOverdue(t.dueAt);
                      return (
                        <tr key={t.id} className="transition hover:bg-slate-50/70">
                          <Td>
                            <Link href={`/ticket/${t.id}`} className="block max-w-[280px]">
                              <span className="block truncate text-[13px] font-medium text-slate-900 hover:text-brand-700">
                                {t.title}
                              </span>
                              <span className="mt-0.5 block text-[11px] text-slate-400">
                                {t.code} · {t.zone?.name ?? t.location ?? "未标注位置"}
                              </span>
                            </Link>
                          </Td>
                          <Td className="text-xs">{TICKET_TYPE_LABEL[t.type as TicketType]}</Td>
                          <Td>
                            <Badge className={STATUS_STYLE[t.status as TicketStatus]}>
                              {STATUS_LABEL[t.status as TicketStatus]}
                            </Badge>
                          </Td>
                          <Td className="text-xs text-slate-500">{t.assignee?.name ?? "待派单"}</Td>
                          <Td>
                            <span className={late ? "text-xs text-red-600" : "text-xs text-slate-500"}>
                              {late ? "已超时 " : ""}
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
        </Card>

        {/* 右侧 */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>片区等级分布</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(Object.keys(levelCount) as Level[]).map((lv) => {
                  const count = levelCount[lv];
                  const pct = latest.length ? Math.round((count / latest.length) * 100) : 0;
                  return (
                    <div key={lv}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <span
                            className="inline-block h-2 w-2 rounded-sm"
                            style={{ background: LEVEL_COLOR[lv] }}
                          />
                          {LEVEL_LABEL[lv]}
                        </span>
                        <span className="tnum text-slate-500">
                          {count} 个片区 · {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: LEVEL_COLOR[lv] }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-[11px] text-slate-400">
                共 {latest.length} 个片区有检查记录
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>重点关注片区</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {worst.length === 0 && <p className="text-xs text-slate-400">暂无检查数据</p>}
              {worst.map((z) => (
                <Link
                  key={z.id}
                  href={`/zone-map?zone=${z.zoneId}`}
                  className="flex items-center justify-between rounded-lg px-2 py-2 transition hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-800">{z.zone.name}</p>
                    <p className="text-[10px] text-slate-400">
                      最近检查 {fromNow(z.submittedAt!)}
                    </p>
                  </div>
                  <span
                    className="tnum shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium text-white"
                    style={{ background: LEVEL_COLOR[(z.level as Level) ?? "D"] }}
                  >
                    {z.totalScore?.toFixed(0)} 分
                  </span>
                </Link>
              ))}
              {worst.some((z) => (z.totalScore ?? 0) < 60) && (
                <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-red-50 px-2.5 py-2 text-[11px] leading-relaxed text-red-700">
                  <TriangleAlert size={12} className="mt-0.5 shrink-0" />
                  存在 D 级片区，建议督办整改并在下次检查中复核。
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
