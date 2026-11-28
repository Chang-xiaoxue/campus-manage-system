import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ZoneMap, type ZoneDatum } from "@/components/biz/zone-map";
import { Card, CardContent } from "@/components/ui/primitives";
import { LEVEL_COLOR, LEVEL_LABEL, type Level } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function ZoneMapPage({
  searchParams,
}: {
  searchParams: Promise<{ zone?: string }>;
}) {
  await requireUser();
  const sp = await searchParams;

  const [zonesRaw, inspections, tickets] = await Promise.all([
    prisma.zone.findMany({
      include: { building: true },
      orderBy: [{ name: "asc" }],
    }),
    prisma.inspect.findMany({
      where: { status: { in: ["SUBMITTED", "REVIEWED"] }, submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      include: { scores: { include: { item: true } } },
    }),
    prisma.ticket.findMany({
      where: { status: { notIn: ["DONE", "ARCHIVED"] } },
      select: { id: true, title: true, status: true, zoneId: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const data: ZoneDatum[] = zonesRaw.map((z) => {
    const list = inspections.filter((i) => i.zoneId === z.id);
    const latest = list[0];
    const zoneTickets = tickets.filter((t) => t.zoneId === z.id);

    return {
      id: z.id,
      name: z.name,
      buildingName: z.building.name,
      orderNo: z.building.orderNo,
      active: z.active,
      level: (latest?.level as Level) ?? null,
      score: latest?.totalScore ?? null,
      lastInspectAt: latest?.submittedAt?.toISOString() ?? null,
      items: latest
        ? latest.scores.map((s) => ({
            name: s.item.name,
            category: s.item.category,
            score: s.score,
            fullScore: s.item.fullScore,
            deduction: s.deduction,
            note: s.note,
          }))
        : [],
      history: list.slice(0, 3).map((i) => ({
        date: (i.submittedAt ?? i.startedAt).toISOString(),
        score: i.totalScore,
        level: i.level ?? "C",
      })),
      openIssues: zoneTickets.length,
      issues: zoneTickets.slice(0, 5).map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
      })),
    };
  });

  // 平均分与等级分布统计只算启用片区，否则停用后会莫名拉低整体成绩
  const withLevel = data.filter((z) => z.level && z.active);
  const inactiveCount = data.filter((z) => !z.active).length;
  const avg =
    withLevel.length > 0
      ? withLevel.reduce((s, z) => s + (z.score ?? 0), 0) / withLevel.length
      : 0;
  const counts: Record<Level, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const z of withLevel) counts[z.level as Level]++;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">四色分片评价图</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          按楼宇划片评价，颜色反映最近一次检查等级；点选片区查看明细与未闭环问题
        </p>
      </div>

      {/* 概览条 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-slate-500">参与评价片区</p>
            <p className="mt-0.5 text-xl font-semibold tnum text-slate-900">
              {data.length - inactiveCount}
            </p>
            {inactiveCount > 0 && (
              <p className="mt-0.5 text-[10px] text-slate-400">另有 {inactiveCount} 个已停用</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-slate-500">平均得分</p>
            <p className="mt-0.5 text-xl font-semibold tnum text-slate-900">
              {avg ? avg.toFixed(1) : "—"}
            </p>
          </CardContent>
        </Card>
        {(Object.keys(counts) as Level[]).map((lv) => (
          <Card key={lv}>
            <CardContent className="p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span
                  className="inline-block h-2 w-2 rounded-sm"
                  style={{ background: LEVEL_COLOR[lv] }}
                />
                {LEVEL_LABEL[lv]}
              </p>
              <p
                className="mt-0.5 text-xl font-semibold tnum"
                style={{ color: LEVEL_COLOR[lv] }}
              >
                {counts[lv]}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <ZoneMap zones={data} initialZoneId={sp?.zone} />
    </div>
  );
}
