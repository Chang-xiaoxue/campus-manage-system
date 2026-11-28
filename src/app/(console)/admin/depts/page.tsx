import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Card } from "@/components/ui/primitives";
import { DeptAdmin, type DeptRow } from "./dept-admin";

export const dynamic = "force-dynamic";

export default async function AdminDeptsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("COMMUNITY", "LEADER");
  const sp = await searchParams;

  const [depts, openByDept] = await Promise.all([
    prisma.dept.findMany({
      orderBy: [{ active: "desc" }, { name: "asc" }],
      include: { _count: { select: { users: true } } },
    }),
    prisma.ticket.groupBy({
      by: ["deptId"],
      where: { deptId: { not: null }, status: { notIn: ["DONE", "ARCHIVED"] } },
      _count: { _all: true },
    }),
  ]);

  const openMap = new Map(openByDept.map((g) => [g.deptId, g._count._all]));

  const rows: DeptRow[] = depts.map((d) => ({
    id: d.id,
    name: d.name,
    type: d.type,
    active: d.active,
    users: d._count.users,
    openTickets: openMap.get(d.id) ?? 0,
  }));

  return (
    <>
      {sp?.error && (
        <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800 ring-1 ring-amber-200">
          {sp.error}
        </p>
      )}

      <Card className="overflow-hidden pb-1">
        <DeptAdmin depts={rows} />
      </Card>
    </>
  );
}
