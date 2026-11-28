"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { STANDARD_MODULE } from "@/lib/constants";
import { fail, done, type ActionResult } from "@/lib/action-result";
import { text, id, inList, dateOnly } from "@/lib/validation";

function refresh() {
  revalidatePath("/admin/standards");
  revalidatePath("/standard");
  revalidatePath("/admin");
}

export async function createStandardAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const module = inList(formData.get("module"), STANDARD_MODULE);
  const title = text(formData.get("title"), 40);
  const content = text(formData.get("content"), 2000);
  const effectiveAt = dateOnly(formData.get("effectiveAt"));

  if (!module) return fail("请选择公示版块");
  if (title.length < 2) return fail("标题至少 2 个字");
  if (content.length < 5) return fail("内容太短，请把口径写清楚");

  const dup = await prisma.standardItem.findFirst({ where: { module, title } });
  if (dup) return fail("该版块下已有同名条目");

  await prisma.standardItem.create({
    data: { module, title, content, effectiveAt, active: true },
  });

  refresh();
  return done(`已新增「${title}」，师生端立即可见`);
}

export async function updateStandardAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const itemId = id(formData.get("id"));
  const module = inList(formData.get("module"), STANDARD_MODULE);
  const title = text(formData.get("title"), 40);
  const content = text(formData.get("content"), 2000);
  const effectiveAt = dateOnly(formData.get("effectiveAt"));

  if (!itemId) return fail("参数缺失");
  if (!module) return fail("请选择公示版块");
  if (title.length < 2) return fail("标题至少 2 个字");
  if (content.length < 5) return fail("内容太短，请把口径写清楚");

  const dup = await prisma.standardItem.findFirst({
    where: { module, title, id: { not: itemId } },
  });
  if (dup) return fail("该版块下已有同名条目");

  await prisma.standardItem.update({
    where: { id: itemId },
    data: { module, title, content, effectiveAt },
  });

  refresh();
  return done("已保存");
}

export async function toggleStandardAction(formData: FormData) {
  await requireRole("COMMUNITY", "LEADER");
  const itemId = id(formData.get("id"));
  if (!itemId) redirect("/admin/standards");

  const target = await prisma.standardItem.findUnique({ where: { id: itemId } });
  if (!target) redirect("/admin/standards");

  await prisma.standardItem.update({
    where: { id: itemId },
    data: { active: !target.active },
  });

  refresh();
  redirect("/admin/standards");
}

export async function deleteStandardAction(formData: FormData) {
  await requireRole("COMMUNITY", "LEADER");
  const itemId = id(formData.get("id"));
  if (!itemId) redirect("/admin/standards");

  await prisma.standardItem.delete({ where: { id: itemId } });
  refresh();
  redirect("/admin/standards");
}
