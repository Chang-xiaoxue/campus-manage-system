import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ZoneAdmin, type BuildingRow, type ZoneRow } from "./zone-admin";

export const dynamic = "force-dynamic";

export default async function AdminZonesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const me = await requireRole("COMMUNITY", "LEADER");
  const sp = await searchParams;

  const [buildings, zones, openByZone] = await Promise.all([
    prisma.building.findMany({
      orderBy: [{ orderNo: "asc" }, { code: "asc" }],
      include: { _count: { select: { zones: true } } },
    }),
    prisma.zone.findMany({
      orderBy: [{ building: { orderNo: "asc" } }, { name: "asc" }],
      include: {
        building: true,
        _count: { select: { inspections: true, tickets: true } },
      },
    }),
    prisma.ticket.groupBy({
      by: ["zoneId"],
      where: { zoneId: { not: null }, status: { notIn: ["DONE", "ARCHIVED"] } },
      _count: { _all: true },
    }),
  ]);

  const openMap = new Map(openByZone.map((g) => [g.zoneId, g._count._all]));

  const buildingRows: BuildingRow[] = buildings.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    orderNo: b.orderNo,
    active: b.active,
    zoneCount: b._count.zones,
  }));

  const zoneRows: ZoneRow[] = zones.map((z) => ({
    id: z.id,
    name: z.name,
    buildingId: z.buildingId,
    buildingName: z.building.name,
    area: z.area,
    active: z.active,
    inspections: z._count.inspections,
    tickets: z._count.tickets,
    openTickets: openMap.get(z.id) ?? 0,
  }));

  return (
    <div className="space-y-4">
      {sp?.error && (
        <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800 ring-1 ring-amber-200">
          {sp.error}
        </p>
      )}

      <ZoneAdmin
        buildings={buildingRows}
        zones={zoneRows}
        canDelete={me.role === "LEADER"}
      />
    </div>
  );
}
