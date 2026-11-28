import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/primitives";
import { ItemAdmin, type ItemRow } from "./item-admin";

export const dynamic = "force-dynamic";

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("COMMUNITY", "LEADER");
  const { id } = await params;

  const template = await prisma.inspectTemplate.findUnique({
    where: { id },
    include: {
      items: {
        orderBy: [{ category: "asc" }, { name: "asc" }],
        include: { _count: { select: { scores: true } } },
      },
      _count: { select: { inspections: true } },
    },
  });

  if (!template) notFound();

  const used = template._count.inspections;
  const rows: ItemRow[] = template.items.map((i) => ({
    id: i.id,
    category: i.category,
    name: i.name,
    weight: i.weight,
    fullScore: i.fullScore,
    criteria: i.criteria,
    scoreCount: i._count.scores,
  }));

  return (
    <div className="space-y-4">
      <Link
        href="/admin/templates"
        className="inline-flex items-center gap-0.5 text-xs text-slate-500 transition hover:text-slate-800"
      >
        <ChevronLeft size={13} />
        检查表列表
      </Link>

      <Card>
        <CardContent className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {template.name}
                <span className="ml-2 text-xs font-normal text-slate-400">
                  v{template.version}
                </span>
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {template.items.length} 个检查项 · 已被 {used} 次检查使用
                {template.active ? " · 启用中" : " · 已停用"}
              </p>
            </div>
            <span
              className={
                template.active
                  ? "rounded bg-emerald-50 px-2 py-1 text-[11px] text-emerald-700"
                  : "rounded bg-slate-100 px-2 py-1 text-[11px] text-slate-500"
              }
            >
              {template.active ? "可用于发起检查" : "不会出现在发起检查中"}
            </span>
          </div>

          {!template.active && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800 ring-1 ring-amber-100">
              该模板已停用：修改检查项不会影响任何在办流程，但要重新启用才会被「开始检查」选中。
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden pb-1">
        <ItemAdmin
          templateId={template.id}
          items={rows}
          lockedReason={
            used > 0
              ? `已被 ${used} 次检查使用：满分与权重锁定，改动会造成新旧得分不可比。需要调整口径请新建一个版本。`
              : null
          }
        />
      </Card>
    </div>
  );
}
