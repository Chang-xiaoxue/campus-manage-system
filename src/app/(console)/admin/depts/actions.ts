"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { DEPT_TYPE } from "@/lib/constants";
import { fail, done, type ActionResult } from "@/lib/action-result";
import { text, id, inList } from "@/lib/validation";

const TYPES = Object.values(DEPT_TYPE);

export async function createDeptAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const name = text(formData.get("name"), 20);
  const type = inList(formData.get("type"), TYPES);

  if (name.length < 2) return fail("部门名称至少 2 个字");
  if (!type) return fail("请选择部门性质");

  const dup = await prisma.dept.findFirst({ where: { name } });
  if (dup) return fail("已存在同名部门");

  await prisma.dept.create({ data: { name, type, active: true } });

  revalidatePath("/admin/depts");
  revalidatePath("/admin");
  return done(`已新增部门「${name}」`);
}

export async function updateDeptAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const deptId = id(formData.get("id"));
  const name = text(formData.get("name"), 20);
  const type = inList(formData.get("type"), TYPES);

  if (!deptId) return fail("参数缺失");
  if (name.length < 2) return fail("部门名称至少 2 个字");
  if (!type) return fail("请选择部门性质");

  const target = await prisma.dept.findUnique({ where: { id: deptId } });
  if (!target) return fail("部门不存在");

  const dup = await prisma.dept.findFirst({ where: { name, id: { not: deptId } } });
  if (dup) return fail("已存在同名部门");

  await prisma.dept.update({ where: { id: deptId }, data: { name, type } });

  revalidatePath("/admin/depts");
  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return done("部门已更新");
}

/**
 * 启用 / 停用
 * 停用前必须先把人员和未闭环工单转移走，否则派单会指向一个"已停用"的承接单位。
 * 这里用 redirect 回传错误，因为列表行内的表单没有 useActionState 通道。
 */
export async function toggleDeptAction(formData: FormData) {
  await requireRole("COMMUNITY", "LEADER");
  const deptId = id(formData.get("id"));
  if (!deptId) redirect("/admin/depts");

  const target = await prisma.dept.findUnique({
    where: { id: deptId },
    include: { _count: { select: { users: true } } },
  });
  if (!target) redirect("/admin/depts");

  if (target.active) {
    if (target._count.users > 0) {
      redirect(
        `/admin/depts?error=${encodeURIComponent(
          `「${target.name}」下还有 ${target._count.users} 名人员，请先在用户页调整归属再停用`
        )}`
      );
    }
    const openTickets = await prisma.ticket.count({
      where: { deptId, status: { notIn: ["DONE", "ARCHIVED"] } },
    });
    if (openTickets > 0) {
      redirect(
        `/admin/depts?error=${encodeURIComponent(
          `「${target.name}」还有 ${openTickets} 件未闭环工单，转办完成后才能停用`
        )}`
      );
    }
  }

  await prisma.dept.update({
    where: { id: deptId },
    data: { active: !target.active },
  });

  revalidatePath("/admin/depts");
  revalidatePath("/admin");
  redirect("/admin/depts");
}
