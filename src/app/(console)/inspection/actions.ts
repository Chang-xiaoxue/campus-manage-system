"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { canEditInspect } from "@/lib/access";
import { calcLevel } from "@/lib/score";
import { createTicket } from "@/lib/workflow/engine";
import { readPhotosField, serializePhotos, parsePhotos } from "@/lib/workflow/photos";
import type { Role } from "@/lib/constants";

export interface ActionResult {
  ok?: boolean;
  error?: string;
}

/** 开始一次检查：生成草稿并预填满分 */
export async function startInspectionAction(formData: FormData) {
  const user = await requireUser();
  if (!["COMMUNITY", "PROPERTY", "LEADER"].includes(user.role)) {
    redirect("/inspection?error=无检查权限");
  }

  const zoneId = String(formData.get("zoneId") ?? "");
  if (!zoneId) redirect("/inspection?error=请选择检查片区");

  const template = await prisma.inspectTemplate.findFirst({
    where: { active: true },
    include: { items: true },
    orderBy: { version: "desc" },
  });
  if (!template) redirect("/inspection?error=检查模板缺失，请先执行 pnpm db:seed");

  const inspect = await prisma.inspect.create({
    data: {
      templateId: template.id,
      zoneId,
      inspectorId: user.id,
      status: "DRAFT",
      scores: {
        create: template.items.map((i) => ({
          itemId: i.id,
          score: i.fullScore,
          deduction: 0,
        })),
      },
    },
  });

  redirect(`/inspection/${inspect.id}`);
}

/** 提交检查：计算加权总分 → 定级 → 扣分项自动生成整改工单 */
export async function submitInspectionAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const user = await requireUser();
  const inspectId = String(formData.get("inspectId") ?? "");
  const raw = String(formData.get("scores") ?? "[]");

  if (!inspectId) return { error: "参数缺失" };

  let parsed: Array<{ itemId: string; score: number; note?: string }>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: "评分数据格式错误" };
  }

  const inspect = await prisma.inspect.findUnique({
    where: { id: inspectId },
    include: { template: { include: { items: true } }, zone: true },
  });
  if (!inspect) return { error: "检查记录不存在" };

  // 角色 + 归属 + 状态三重校验：只有本次检查的检查人本人能提交草稿
  const editable = canEditInspect(inspect, user);
  if (!editable.ok) return { error: editable.reason! };

  const items = inspect.template.items;

  // 前置校验：扣分必须写现场说明，且必须留下现场照片
  for (const item of items) {
    const found = parsed.find((p) => p.itemId === item.id);
    const rawScore = Number(found?.score ?? item.fullScore);
    const score = Math.max(
      0,
      Math.min(item.fullScore, Number.isFinite(rawScore) ? rawScore : item.fullScore)
    );
    if (item.fullScore - score <= 0) continue;

    if (!found?.note?.trim()) {
      return { error: `「${item.name}」扣分必须填写现场说明` };
    }
    if (readPhotosField(formData.get(`photos_${item.id}`)).length === 0) {
      return { error: `「${item.name}」扣分必须上传至少 1 张现场照片` };
    }
  }

  let gained = 0;
  let maxWeighted = 0;

  const scoreRows = items.map((item) => {
    const found = parsed.find((p) => p.itemId === item.id);
    const rawScore = Number(found?.score ?? item.fullScore);
    const score = Math.max(0, Math.min(item.fullScore, Number.isFinite(rawScore) ? rawScore : item.fullScore));
    const deduction = Math.round((item.fullScore - score) * 10) / 10;
    gained += score * item.weight;
    maxWeighted += item.fullScore * item.weight;
    return {
      itemId: item.id,
      score,
      deduction,
      note: deduction > 0 ? found!.note!.trim() : null,
      photos: deduction > 0 ? serializePhotos(readPhotosField(formData.get(`photos_${item.id}`))) : null,
    };
  });

  const totalScore = maxWeighted > 0 ? Math.round((gained / maxWeighted) * 1000) / 10 : 0;
  const level = calcLevel(totalScore);

  await prisma.$transaction([
    prisma.inspectScore.deleteMany({ where: { inspectId } }),
    prisma.inspectScore.createMany({
      data: scoreRows.map((s) => ({ ...s, inspectId })),
    }),
    prisma.inspect.update({
      where: { id: inspectId },
      data: {
        totalScore,
        level,
        status: "SUBMITTED",
        submittedAt: new Date(),
        remark:
          level === "D"
            ? "问题集中，要求物业 3 日内提交整改方案"
            : level === "C"
              ? "存在明显扣分项，需限期整改"
              : null,
      },
    }),
  ]);

  // 扣分项 → 整改工单（闭环起点）
  const issues = scoreRows.filter((s) => s.deduction > 0);
  for (const s of issues) {
    const item = items.find((i) => i.id === s.itemId)!;
    await createTicket(
      {
        type: "INSPECT_ISSUE",
        title: `${inspect.zone.name}：${item.name}`,
        desc: `本次检查扣 ${s.deduction} 分。${s.note ?? ""}`,
        location: inspect.zone.name,
        zoneId: inspect.zoneId,
        inspectId: inspect.id,
        sourceType: "INSPECTION",
        sourceId: inspect.id,
        // 现场照片同时成为整改单的"整改前"证据
        photos: parsePhotos(s.photos),
      },
      { id: user.id, role: user.role as Role }
    );
  }

  revalidatePath("/inspection");
  revalidatePath(`/inspection/${inspectId}`);
  revalidatePath("/zone-map");
  revalidatePath("/ticket");
  revalidatePath("/dashboard");

  return { ok: true };
}
