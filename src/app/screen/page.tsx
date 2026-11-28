import Link from "next/link";
import { prisma } from "@/lib/db";
import { ScreenClock } from "./clock";
import {
  LEVEL_COLOR,
  LEVEL_LABEL,
  STATUS_LABEL,
  TICKET_TYPE_LABEL,
  type Level,
  type TicketType,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function ScreenPage() {
  const now = new Date();
  const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const since14 = new Date(dayStart(now).getTime() - 13 * 86400000);

  const [zones, inspections, tickets14, typeGroups, openCount, overdueCount, feedbackAgg, latest] =
    await Promise.all([
      prisma.zone.findMany({ include: { building: true } }),
      prisma.inspect.findMany({
        where: { status: { in: ["SUBMITTED", "REVIEWED"] }, submittedAt: { not: null } },
        orderBy: { submittedAt: "desc" },
        select: { zoneId: true, level: true, totalScore: true, submittedAt: true },
      }),
      prisma.ticket.findMany({
        where: { createdAt: { gte: since14 } },
        select: { createdAt: true, type: true },
      }),
      prisma.ticket.groupBy({ by: ["type"], _count: true }),
      prisma.ticket.count({ where: { status: { notIn: ["DONE", "ARCHIVED"] } } }),
      prisma.ticket.count({
        where: { status: { notIn: ["DONE", "ARCHIVED"] }, dueAt: { lt: now } },
      }),
      prisma.feedback.aggregate({ _avg: { rating: true }, _count: true }),
      prisma.ticket.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, title: true, status: true, type: true, createdAt: true },
      }),
    ]);

  // 每片区最新检查
  const latestByZone = new Map<string, (typeof inspections)[number]>();
  for (const i of inspections) if (!latestByZone.has(i.zoneId)) latestByZone.set(i.zoneId, i);
  const zoneLatest = Array.from(latestByZone.values());

  const levelCount: Record<Level, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const z of zoneLatest) if (z.level) levelCount[z.level as Level]++;
  const avgScore =
    zoneLatest.length > 0
      ? zoneLatest.reduce((s, z) => s + (z.totalScore ?? 0), 0) / zoneLatest.length
      : 0;

  // 14 天趋势
  const days: Array<{ label: string; count: number }> = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(dayStart(now).getTime() - i * 86400000);
    const nextD = new Date(d.getTime() + 86400000);
    const count = tickets14.filter((t) => t.createdAt >= d && t.createdAt < nextD).length;
    days.push({ label: `${d.getMonth() + 1}/${d.getDate()}`, count });
  }
  const maxDay = Math.max(1, ...days.map((d) => d.count));

  // 类型分布
  const totalTickets = typeGroups.reduce((s, g) => s + g._count, 0) || 1;

  // 片区排名（按楼宇分组绘制）
  const sortedZones = [...zones].sort((a, b) =>
    a.building.orderNo === b.building.orderNo
      ? a.name.localeCompare(b.name)
      : a.building.orderNo - b.building.orderNo
  );

  const kpis = [
    { label: "在管片区", value: zones.length, unit: "个" },
    { label: "平均得分", value: avgScore ? avgScore.toFixed(1) : "—", unit: "分" },
    { label: "未闭环工单", value: openCount, unit: "件" },
    { label: "超时工单", value: overdueCount, unit: "件", danger: overdueCount > 0 },
    {
      label: "处理满意度",
      value: feedbackAgg._avg.rating ? feedbackAgg._avg.rating.toFixed(1) : "—",
      unit: `分 · ${feedbackAgg._count} 评价`,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 p-5 text-white">
      {/* 头部 */}
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-wide">校园数智化管理平台</h1>
            <p className="text-[11px] text-white/40">运行态势总览 · 物业检查评价与问题闭环</p>
          </div>
        </div>
        <div className="flex items-center gap-5">
          <Link
            href="/dashboard"
            className="rounded-lg px-3 py-1.5 text-[11px] text-white/60 ring-1 ring-white/15 transition hover:bg-white/5"
          >
            返回后台
          </Link>
          <ScreenClock />
        </div>
      </header>

      {/* KPI */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl bg-white/[0.04] p-4 ring-1 ring-white/10">
            <p className="text-[11px] text-white/45">{k.label}</p>
            <p
              className={`mt-1 text-2xl font-semibold tnum ${
                k.danger ? "text-red-400" : "text-white"
              }`}
            >
              {k.value}
              <span className="ml-1 text-[11px] font-normal text-white/30">{k.unit}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-12">
        {/* 四色分片图 */}
        <div className="rounded-xl bg-white/[0.04] p-4 ring-1 ring-white/10 lg:col-span-8">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[13px] font-medium text-white/85">分区划片评价图</p>
            <div className="flex items-center gap-3">
              {(Object.keys(LEVEL_COLOR) as Level[]).map((lv) => (
                <span key={lv} className="flex items-center gap-1 text-[10px] text-white/40">
                  <span
                    className="inline-block h-2 w-2 rounded-sm"
                    style={{ background: LEVEL_COLOR[lv] }}
                  />
                  {LEVEL_LABEL[lv]} {levelCount[lv]}
                </span>
              ))}
            </div>
          </div>

          <svg viewBox="0 0 900 300" className="h-auto w-full">
            {sortedZones.map((z, idx) => {
              const lv = latestByZone.get(z.id)?.level as Level | undefined;
              const score = latestByZone.get(z.id)?.totalScore;
              const col = idx % 6;
              const row = Math.floor(idx / 6);
              const w = 128;
              const h = 84;
              const x = 20 + col * (w + 18);
              const y = 22 + row * (h + 56);
              const color = lv ? LEVEL_COLOR[lv] : "#334155";
              return (
                <g key={z.id}>
                  <text x={x} y={y - 7} fontSize="10" fill="rgba(255,255,255,0.35)">
                    {z.building.name}
                  </text>
                  <rect x={x} y={y} width={w} height={h} rx="7" fill={color} opacity="0.9" />
                  <text
                    x={x + w / 2}
                    y={y + h / 2 - 4}
                    textAnchor="middle"
                    fontSize="10"
                    fill="rgba(255,255,255,0.85)"
                  >
                    {z.name.replace(z.building.name, "")}
                  </text>
                  <text
                    x={x + w / 2}
                    y={y + h / 2 + 16}
                    textAnchor="middle"
                    fontSize="18"
                    fontWeight="600"
                    fill="#fff"
                  >
                    {score !== undefined ? score.toFixed(0) : "—"}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* 类型分布 */}
        <div className="rounded-xl bg-white/[0.04] p-4 ring-1 ring-white/10 lg:col-span-4">
          <p className="mb-3 text-[13px] font-medium text-white/85">工单类型分布</p>
          <div className="space-y-3">
            {typeGroups
              .sort((a, b) => b._count - a._count)
              .map((g) => {
                const pct = Math.round((g._count / totalTickets) * 100);
                return (
                  <div key={g.type}>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="text-white/60">
                        {TICKET_TYPE_LABEL[g.type as TicketType] ?? g.type}
                      </span>
                      <span className="tnum text-white/40">
                        {g._count} · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-brand-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>

          <p className="mb-2 mt-5 text-[13px] font-medium text-white/85">最新工单</p>
          <div className="space-y-1">
            {latest.map((t) => (
              <Link
                key={t.id}
                href={`/ticket/${t.id}`}
                className="flex items-center justify-between gap-2 rounded px-1.5 py-1 transition hover:bg-white/5"
              >
                <span className="min-w-0 truncate text-[11px] text-white/60">{t.title}</span>
                <span className="shrink-0 text-[10px] text-white/30">
                  {STATUS_LABEL[t.status as keyof typeof STATUS_LABEL]}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* 趋势 */}
        <div className="rounded-xl bg-white/[0.04] p-4 ring-1 ring-white/10 lg:col-span-12">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[13px] font-medium text-white/85">近 14 天工单新增</p>
            <p className="text-[10px] text-white/35">
              合计 {days.reduce((s, d) => s + d.count, 0)} 件
            </p>
          </div>
          <div className="flex items-end gap-1.5">
            {days.map((d) => (
              <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[9px] tnum text-white/40">{d.count || ""}</span>
                <div
                  className="w-full rounded-t bg-gradient-to-t from-brand-600/40 to-brand-400"
                  style={{ height: `${Math.max(3, (d.count / maxDay) * 64)}px` }}
                />
                <span className="text-[9px] text-white/25">{d.label.split("/")[1]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-[10px] text-white/20">
        数据每分钟自动刷新 · 演示环境
      </p>
    </div>
  );
}
