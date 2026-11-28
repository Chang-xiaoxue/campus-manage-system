import { requireUser } from "@/lib/auth";
import { AppShell } from "@/components/biz/app-shell";
import type { Role } from "@/lib/constants";

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <AppShell
      user={{
        name: user.name,
        role: user.role as Role,
        title: user.title,
        dept: user.dept?.name ?? null,
      }}
    >
      {children}
    </AppShell>
  );
}
