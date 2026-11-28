import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { assertInspectVisible } from "@/lib/access";
import { InspectForm } from "./inspect-form";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import {
  INSPECT_CATEGORY,
  LEVEL_COLOR,
  LEVEL_LABEL,
  STATUS_LABEL,
  STATUS_STYLE,
  type Level,
  type TicketStatus,
} from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function InspectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole("COMMUNITY", "PROPERTY", "LEADER");
  const { id } = await params;

  const inspect = await prisma.inspect.findUnique({
    where: { id },
    include: {
      template: { include: { items: true } },
      zone: { include: { building: true } },
      inspector: true,
      scores: true,
      issues: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!inspect) notFound();

  // 草稿只有检查人本人可见；已提交的对三个业务角色开放
  await assertInspectVisible(inspect.id, user);

  // 已提交只读；草稿状态下也仅检查人本人可编辑
  const readonly = inspect.status !== "DRAFT" || inspect.inspectorId !== user.id;

  // 按预设分类顺序排列检查项
  const order = (c: string) => {
    const idx = (INSPECT_CATEGORY as readonly string[]).indexOf(c);
    return idx === -1 ? 99 : idx;
  };
  const items = [...inspect.template.items].sort((a, b) => order(a.category) - order(b.category));

  return (
    <div className="space-y-4">
      <Link
        href="/inspection"
        className="inline-flex items-center gap-1 text-xs text-slate-500 transition hover:text-slate-800"
      >
        <ArrowLeft size={13} />
        返回检查列表
      </Link>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 p-5">
          <div
            className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl text-white"
            style={{
              background: inspect.level ? LEVEL_COLOR[inspect.level as Level] : "#94a3b8",
            }}
          >
            <span className="text-xl font-bold leading-none tnum">
              {inspect.status === "DRAFT" ? "—" : inspect.totalScore.toFixed(0)}
            </span>
            <span className="mt-1 text-[10px] opacity-90">
              {inspect.level ? LEVEL_LABEL[inspect.level as Level] : "待提交"}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-slate-900">
              {inspect.zone.building.name} · {inspect.zone.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              检查人 {inspect.inspector.name} · 开始于 {fmtDateTime(inspect.startedAt)}
              {inspect.submittedAt && ` · 提交于 ${fmtDateTime(inspect.submittedAt)}`}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              模板：{inspect.template.name} v{inspect.template.version} · 共 {items.length} 个检查项
            </p>
          </div>

          <Badge className="bg-slate-50 text-slate-600 ring-slate-200">
            {readonly ? "只读" : "待提交"}
          </Badge>
        </CardContent>
      </Card>

      {inspect.remark && (
        <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-100">
          {inspect.remark}
        </p>
      )}

      <InspectForm
        inspectId={inspect.id}
        items={items.map((i) => ({
          id: i.id,
          name: i.name,
          category: i.category,
          fullScore: i.fullScore,
          weight: i.weight,
          criteria: i.criteria,
        }))}
        initial={inspect.scores.map((s) => ({
          itemId: s.itemId,
          score: s.score,
          note: s.note,
        }))}
        readonly={readonly}
      />

      {inspect.issues.length > 0 && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>本次检查生成的整改单</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                共 {inspect.issues.length} 条，整改闭环后片区告警自动消除
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {inspect.issues.map((t) => (
              <Link
                key={t.id}
                href={`/ticket/${t.id}`}
                className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 ring-1 ring-slate-100 transition hover:bg-slate-50"
              >
                <span className="min-w-0 flex-1 truncate text-[12px] text-slate-700">
                  {t.title}
                </span>
                <Badge className={STATUS_STYLE[t.status as TicketStatus]}>
                  {STATUS_LABEL[t.status as TicketStatus]}
                </Badge>
                <ArrowRight size={13} className="shrink-0 text-slate-300" />
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
