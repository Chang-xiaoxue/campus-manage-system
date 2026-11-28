import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { readSession } from "./session";
import type { Role } from "@/lib/constants";

/**
 * 当前登录用户（含部门）
 * 用 React cache 保证同一次请求内只查一次库
 */
export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    include: { dept: true },
  });

  if (!user || !user.active) return null;
  return user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role as Role)) {
    redirect("/dashboard?denied=1");
  }
  return user;
}

export type CurrentUser = Awaited<ReturnType<typeof getCurrentUser>>;
