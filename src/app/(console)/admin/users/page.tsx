import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Card } from "@/components/ui/primitives";
import { UserAdmin } from "./user-admin";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const me = await requireRole("COMMUNITY", "LEADER");

  const [users, depts] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ active: "desc" }, { role: "asc" }, { createdAt: "asc" }],
      include: { dept: true },
    }),
    prisma.dept.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] }),
  ]);

  return (
    <Card className="overflow-hidden pb-1">
      <UserAdmin
        canManageLeader={me.role === "LEADER"}
        depts={depts.map((d) => ({ id: d.id, name: d.name, active: d.active }))}
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          phone: u.phone,
          role: u.role,
          title: u.title,
          active: u.active,
          deptId: u.deptId,
          deptName: u.dept?.name ?? null,
        }))}
      />
    </Card>
  );
}
