"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export interface ActionResult {
  ok?: boolean;
  error?: string;
}

/** 编制 / 修订年度安全工作方案：同年度只保留一份生效 */
export async function saveSafetyPlanAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const user = await requireRole("COMMUNITY", "LEADER");

  const title = String(formData.get("title") ?? "").trim();
  const year = Number(formData.get("year") ?? 0);
  const content = String(formData.get("content") ?? "").trim();

  if (!title) return { error: "请填写方案名称" };
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return { error: "请选择有效的年度" };
  }
  if (content.length < 10) return { error: "方案内容过短，请写明工作目标与实施安排" };

  try {
    const existing = await prisma.safetyPlan.findFirst({ where: { year } });

    if (existing) {
      await prisma.safetyPlan.update({
        where: { id: existing.id },
        data: { title, content, ownerId: user.id, active: true },
      });
    } else {
      // 旧年度方案自动失效，避免出现多份并行
      await prisma.safetyPlan.updateMany({ data: { active: false } });
      await prisma.safetyPlan.create({
        data: { title, year, content, ownerId: user.id, active: true },
      });
    }
  } catch {
    return { error: "保存失败，请稍后重试" };
  }

  revalidatePath("/safety");
  return { ok: true };
}

/** 登记一条安全工作开展记录 */
export async function createSafetyRecordAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("PROPERTY", "COMMUNITY", "LEADER");

  const type = String(formData.get("type") ?? "").trim();
  const occurredAt = String(formData.get("occurredAt") ?? "").trim();
  const desc = String(formData.get("desc") ?? "").trim();

  if (!type) return { error: "请选择工作类型" };
  if (!desc) return { error: "请填写工作内容" };

  const plan = await prisma.safetyPlan.findFirst({ where: { active: true } });
  if (!plan) {
    return { error: "尚未制定安全工作方案，请先编制方案再登记记录" };
  }

  const when = occurredAt ? new Date(`${occurredAt}T09:00:00`) : new Date();
  if (Number.isNaN(when.getTime())) return { error: "日期格式不正确" };

  let photos: string | null = null;
  const raw = formData.get("photos");
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        photos = JSON.stringify(parsed.filter((x) => typeof x === "string").slice(0, 6));
      }
    } catch {
      /* 忽略非法附件字段 */
    }
  }

  try {
    await prisma.safetyRecord.create({
      data: { planId: plan.id, type, occurredAt: when, desc, photos },
    });
  } catch {
    return { error: "登记失败，请稍后重试" };
  }

  revalidatePath("/safety");
  revalidatePath("/dashboard");

  return { ok: true };
}
