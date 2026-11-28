import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ticketVisibleWhere } from "@/lib/access";
import { safetyFilterWhere } from "@/lib/filters";
import { pageSlice, parseListQuery, withQuery } from "@/lib/query";
import { TicketCreate } from "@/components/biz/ticket-create";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/ui/toolbar";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
} from "@/components/ui/primitives";
import { SAFETY_TYPE } from "@/lib/constants";
import { fmtDate } from "@/lib/utils";
import { SafetyPlanEditor, SafetyRecordForm } from "./safety-forms";

export const dynamic = "force-dynamic";

export default async function SafetyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("PROPERTY", "COMMUNITY", "LEADER");
  const sp = await searchParams;
  const q = parseListQuery(sp, { pageSize: 10 });

  const plan = await prisma.safetyPlan.findFirst({
    where: { active: true },
    include: { owner: true },
  });

  const recordWhere = plan
    ? { AND: [{ planId: plan.id }, safetyFilterWhere(q)] }
    : undefined;

  const [records, recordTotal, counts, hazards, zones] = await Promise.all([
    plan
      ? prisma.safetyRecord.findMany({
          where: recordWhere,
          ...pageSlice(q),
          orderBy: { occurredAt: "desc" },
        })
      : Promise.resolve([]),
    plan ? prisma.safetyRecord.count({ where: recordWhere }) : Promise.resolve(0),
    plan
      ? prisma.safetyRecord.groupBy({
          by: ["type"],
          where: { planId: plan.id },
          _count: { _all: true },
        })
      : Promise.resolve([] as Array<{ type: string; _count: { _all: number } }>),
    prisma.ticket.findMany({
      where: { type: "SAFETY", AND: [ticketVisibleWhere(user)] },
      orderBy: { createdAt: "desc" },
      include: { zone: true },
      take: 6,
    }),
    prisma.zone.findMany({
      include: { building: true },
      orderBy: [{ building: { orderNo: "asc" } }, { name: "asc" }],
    }),
  ]);

  const countMap = Object.fromEntries(counts.map((c) => [c.type, c._count._all]));
  const totalHazards = Object.values(countMap).reduce((a, b) => a + b, 0);
  const openHazards = hazards.filter((h) => !["DONE", "ARCHIVED"].includes(h.status));
  const canEditPlan = ["COMMUNITY", "LEADER"].includes(user.role);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">安全工作</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            依据安全工作方案有序开展，记录宣传、排查、清理与演练情况
          </p>
        </div>
        <TicketCreate
          type="SAFETY"
          trigger="上报隐患"
          zones={zones
            .filter((z) => z.active)
            .map((z) => ({
              id: z.id,
              name: z.name,
              buildingName: z.building.name,
            }))}
        />
      </div>

      {plan ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{plan.title}</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                {plan.year} 年度 · 责任人 {plan.owner.name} · 已登记 {recordTotal} 条工作记录
              </p>
            </div>
            <SafetyPlanEditor
              plan={{ title: plan.title, year: plan.year, content: plan.content }}
              canEdit={canEditPlan}
            />
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">
              {plan.content}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Empty
              title="尚未制定安全工作方案"
              desc="编制方案后可登记宣传、排查、清理与演练等开展记录"
              action={
                <div className="mt-2">
                  <SafetyPlanEditor plan={null} canEdit={canEditPlan} />
                </div>
              }
            />
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {SAFETY_TYPE.map((t) => (
          <Card key={t}>
            <CardContent className="p-3.5">
              <p className="text-[11px] text-slate-500">{t}</p>
              <p className="mt-0.5 text-xl font-semibold tnum text-slate-900">
                {countMap[t] ?? 0}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>
                工作开展记录
                <span className="ml-2 text-xs font-normal text-slate-400">
                  共 {recordTotal} 条
                </span>
              </CardTitle>
            </div>
            <SafetyRecordForm hasPlan={!!plan} />
          </CardHeader>

          <FilterBar
            action="/safety"
            q={q.q}
            qPlaceholder="搜索工作内容"
            selects={[
              {
                name: "status",
                value: q.status,
                options: [
                  { value: "", label: "全部类型" },
                  ...SAFETY_TYPE.map((t) => ({ value: t, label: t })),
                ],
              },
            ]}
            from={q.from}
            to={q.to}
          />

          <CardContent className="pt-0">
            {records.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">
                {plan ? "还没有登记记录，点击右上角「登记工作记录」开始" : "先编制方案再登记记录"}
              </p>
            )}
            <div className="divide-y divide-slate-100">
              {records.map((r) => (
                <div key={r.id} className="flex gap-3 py-3 first:pt-3 last:pb-0">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[13px] font-medium text-slate-800">{r.type}</p>
                      <span className="shrink-0 text-[11px] text-slate-400 tnum">
                        {fmtDate(r.occurredAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{r.desc}</p>
                    <RecordPhotos photos={r.photos} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>

          <Pagination
            page={q.page}
            total={recordTotal}
            pageSize={q.pageSize}
            hrefForPage={(p) => withQuery("/safety", q, { page: p })}
          />
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>安全隐患</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                {openHazards.length} 处未闭环（最近 6 条）
              </p>
            </div>
            <Link
              href="/ticket?type=SAFETY"
              className="shrink-0 text-[11px] text-brand-600 hover:underline"
            >
              查看全部
            </Link>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {hazards.map((h) => (
                <Link
                  key={h.id}
                  href={`/ticket/${h.id}`}
                  className="block rounded-lg bg-slate-50/70 px-2.5 py-2 ring-1 ring-slate-100 transition hover:bg-slate-100"
                >
                  <p className="truncate text-[12px] font-medium text-slate-800">{h.title}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {h.zone?.name ?? h.location} · {fmtDate(h.createdAt)}
                  </p>
                </Link>
              ))}
              {hazards.length === 0 && (
                <p className="text-xs text-slate-400">暂无安全隐患记录</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/** 记录附带的现场照片 */
function RecordPhotos({ photos }: { photos: string | null }) {
  if (!photos) return null;

  let urls: string[] = [];
  try {
    const parsed = JSON.parse(photos);
    if (Array.isArray(parsed)) urls = parsed.filter((x) => typeof x === "string");
  } catch {
    return null;
  }
  if (urls.length === 0) return null;

  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {urls.map((u) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={u}
          src={u}
          alt="现场照片"
          className="h-12 w-12 rounded object-cover ring-1 ring-slate-200"
        />
      ))}
    </div>
  );
}
