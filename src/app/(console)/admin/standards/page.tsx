import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Card } from "@/components/ui/primitives";
import { StandardAdmin, type StandardRow } from "./standard-admin";

export const dynamic = "force-dynamic";

export default async function AdminStandardsPage() {
  await requireRole("COMMUNITY", "LEADER");

  const items = await prisma.standardItem.findMany({
    orderBy: [{ module: "asc" }, { active: "desc" }, { title: "asc" }],
  });

  const rows: StandardRow[] = items.map((i) => ({
    id: i.id,
    module: i.module,
    title: i.title,
    content: i.content,
    effectiveAt: i.effectiveAt,
    active: i.active,
  }));

  return (
    <Card className="overflow-hidden pb-1">
      <StandardAdmin items={rows} />
    </Card>
  );
}
