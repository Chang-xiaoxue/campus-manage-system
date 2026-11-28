"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { WORKLOG_CATEGORY } from "@/lib/constants";

export interface ActionResult {
  ok?: boolean;
  error?: string;
}

/** 登记一条日常工作 */
export async function createWorkLogAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const user = await requireRole("PROPERTY", "COMMUNITY");

  const category = String(formData.get("category") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const occurredAt = String(formData.get("occurredAt") ?? "").trim();

  if (!category) return { error: "请选择工作类别" };
  if (!WORKLOG_CATEGORY.includes(category as (typeof WORKLOG_CATEGORY)[number])) {
    return { error: "工作类别取值非法" };
  }
  if (content.length < 4) return { error: "请把工作内容写清楚一些（至少 4 个字）" };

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
    await prisma.workLog.create({
      data: {
        userId: user.id,
        category,
        content,
        occurredAt: when,
        photos,
      },
    });
  } catch {
    return { error: "登记失败，请稍后重试" };
  }

  revalidatePath("/worklog");
  revalidatePath("/dashboard");
  return { ok: true };
}
