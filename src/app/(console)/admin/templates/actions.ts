"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { fail, done, type ActionResult } from "@/lib/action-result";
import { text, id, int } from "@/lib/validation";

function back(msg: string): never {
  redirect(`/admin/templates?error=${encodeURIComponent(msg)}`);
}

function refresh(templateId?: string) {
  revalidatePath("/admin/templates");
  if (templateId) revalidatePath(`/admin/templates/${templateId}`);
  revalidatePath("/admin");
  revalidatePath("/inspection");
}

export async function createTemplateAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const name = text(formData.get("name"), 30);
  const version = int(formData.get("version"), 1, 1, 99);

  if (name.length < 2) return fail("模板名称至少 2 个字");

  const dup = await prisma.inspectTemplate.findFirst({ where: { name, version } });
  if (dup) return fail(`已存在「${name}」v${version}，请换一个版本号`);

  await prisma.inspectTemplate.create({
    data: { name, version, active: true },
  });

  refresh();
  return done(`已新增模板「${name}」v${version}，接着添加检查项`);
}

export async function updateTemplateAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const templateId = id(formData.get("id"));
  const name = text(formData.get("name"), 30);
  const version = int(formData.get("version"), 1, 1, 99);

  if (!templateId) return fail("参数缺失");
  if (name.length < 2) return fail("模板名称至少 2 个字");

  const dup = await prisma.inspectTemplate.findFirst({
    where: { name, version, id: { not: templateId } },
  });
  if (dup) return fail(`已存在「${name}」v${version}`);

  await prisma.inspectTemplate.update({
    where: { id: templateId },
    data: { name, version },
  });

  refresh(templateId);
  return done("模板已更新");
}

export async function toggleTemplateAction(formData: FormData) {
  await requireRole("COMMUNITY", "LEADER");
  const templateId = id(formData.get("id"));
  if (!templateId) back("参数缺失");

  const target = await prisma.inspectTemplate.findUnique({ where: { id: templateId } });
  if (!target) back("模板不存在");

  if (target.active) {
    const activeCount = await prisma.inspectTemplate.count({ where: { active: true } });
    if (activeCount <= 1) back("至少要保留一套启用中的模板，否则无法发起检查");
  } else {
    const items = await prisma.inspectItem.count({ where: { templateId } });
    if (items === 0) back("该模板还没有检查项，先添加检查项再启用");
  }

  await prisma.inspectTemplate.update({
    where: { id: templateId },
    data: { active: !target.active },
  });

  refresh(templateId);
  redirect("/admin/templates");
}

export async function deleteTemplateAction(formData: FormData) {
  await requireRole("LEADER");
  const templateId = id(formData.get("id"));
  if (!templateId) back("参数缺失");

  const used = await prisma.inspect.count({ where: { templateId } });
  if (used > 0) back(`该模板已被 ${used} 次检查使用，不能删除；如需替换请停用并新建版本`);

  await prisma.inspectTemplate.delete({ where: { id: templateId } });
  refresh();
  redirect("/admin/templates");
}
