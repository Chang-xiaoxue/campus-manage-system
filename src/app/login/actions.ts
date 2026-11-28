"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth/session";
import type { Role } from "@/lib/constants";

/**
 * 演示用：按角色一键登录
 * 取该角色下第一个启用账号，不校验密码（仅在原型环境可用）
 */
export async function loginAsRole(formData: FormData) {
  const role = String(formData.get("role") || "") as Role;
  if (!role) redirect("/login?error=参数缺失");

  const user = await prisma.user.findFirst({
    where: { role, active: true },
    orderBy: { createdAt: "asc" },
  });

  if (!user) {
    redirect("/login?error=演示账号尚未初始化，请先执行 pnpm db:seed");
  }

  await createSession({ uid: user.id, role: user.role as Role, name: user.name });
  redirect("/dashboard");
}

/** 账号密码登录 */
export async function loginWithPassword(formData: FormData) {
  const phone = String(formData.get("phone") || "").trim();
  const password = String(formData.get("password") || "");

  if (!phone || !password) redirect("/login?error=请输入手机号与密码");

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || !user.active) redirect("/login?error=账号不存在或已停用");

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) redirect("/login?error=密码错误");

  await createSession({ uid: user.id, role: user.role as Role, name: user.name });
  redirect("/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
