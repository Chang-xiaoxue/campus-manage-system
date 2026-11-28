import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Card } from "@/components/ui/primitives";
import { TemplateAdmin, type TemplateRow } from "./template-admin";

export const dynamic = "force-dynamic";

export default async function AdminTemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const me = await requireRole("COMMUNITY", "LEADER");
  const sp = await searchParams;

  const templates = await prisma.inspectTemplate.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }, { version: "desc" }],
    include: { _count: { select: { items: true, inspections: true } } },
  });

  const rows: TemplateRow[] = templates.map((t) => ({
    id: t.id,
    name: t.name,
    version: t.version,
    active: t.active,
    itemCount: t._count.items,
    inspectCount: t._count.inspections,
  }));

  return (
    <div className="space-y-4">
      {sp?.error && (
        <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800 ring-1 ring-amber-200">
          {sp.error}
        </p>
      )}

      <Card className="overflow-hidden pb-1">
        <TemplateAdmin templates={rows} canDelete={me.role === "LEADER"} />
      </Card>
    </div>
  );
}
