"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { INSPECT_CATEGORY } from "@/lib/constants";
import { fail, done, type ActionResult } from "@/lib/action-result";
import { text, optText, id, num, inList } from "@/lib/validation";

function refresh(templateId: string) {
  revalidatePath(`/admin/templates/${templateId}`);
  revalidatePath("/admin/templates");
  revalidatePath("/inspection");
}

async function loadTemplate(templateId: string) {
  return prisma.inspectTemplate.findUnique({
    where: { id: templateId },
    include: { _count: { select: { inspections: true } } },
  });
}

export async function createItemAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const templateId = id(formData.get("templateId"));
  const category = inList(formData.get("category"), INSPECT_CATEGORY);
  const name = text(formData.get("name"), 40);
  const weight = num(formData.get("weight"), 1, 0.1, 10);
  const fullScore = num(formData.get("fullScore"), 10, 1, 100);
  const criteria = optText(formData.get("criteria"), 200);

  if (!templateId) return fail("参数缺失");
  if (!category) return fail("请选择检查分类");
  if (name.length < 2) return fail("检查项名称至少 2 个字");

  const template = await loadTemplate(templateId);
  if (!template) return fail("模板不存在");

  const dup = await prisma.inspectItem.findFirst({ where: { templateId, name } });
  if (dup) return fail("该模板下已有同名检查项");

  await prisma.inspectItem.create({
    data: { templateId, category, name, weight, fullScore, criteria },
  });

  refresh(templateId);
  return done(`已添加检查项「${name}」`);
}

export async function updateItemAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const itemId = id(formData.get("id"));
  const category = inList(formData.get("category"), INSPECT_CATEGORY);
  const name = text(formData.get("name"), 40);
  const weight = num(formData.get("weight"), 1, 0.1, 10);
  const fullScore = num(formData.get("fullScore"), 10, 1, 100);
  const criteria = optText(formData.get("criteria"), 200);

  if (!itemId) return fail("参数缺失");
  if (!category) return fail("请选择检查分类");
  if (name.length < 2) return fail("检查项名称至少 2 个字");

  const item = await prisma.inspectItem.findUnique({
    where: { id: itemId },
    include: { template: { include: { _count: { select: { inspections: true } } } } },
  });
  if (!item) return fail("检查项不存在");

  const used = item.template._count.inspections;
  const changedScore = item.fullScore !== fullScore || item.weight !== weight;
  if (used > 0 && changedScore) {
    return fail(
      `该模板已被 ${used} 次检查使用，改动满分或权重会让历史得分不可比。请新建一个版本再调整口径。`
    );
  }

  const dup = await prisma.inspectItem.findFirst({
    where: { templateId: item.templateId, name, id: { not: itemId } },
  });
  if (dup) return fail("该模板下已有同名检查项");

  await prisma.inspectItem.update({
    where: { id: itemId },
    data: { category, name, weight, fullScore, criteria },
  });

  refresh(item.templateId);
  return done("检查项已更新");
}

/** 删除检查项：只要被任何一次检查打过分的，一律不允许删 */
export async function deleteItemAction(formData: FormData) {
  await requireRole("COMMUNITY", "LEADER");

  const itemId = id(formData.get("id"));
  const templateId = id(formData.get("templateId"));
  if (!itemId || !templateId) return;

  const [scores, remaining] = await Promise.all([
    prisma.inspectScore.count({ where: { itemId } }),
    prisma.inspectItem.count({ where: { templateId } }),
  ]);
  if (scores > 0) return;
  if (remaining <= 1) return; // 至少留一项，否则评分页会空白

  await prisma.inspectItem.delete({ where: { id: itemId } });
  refresh(templateId);
}
