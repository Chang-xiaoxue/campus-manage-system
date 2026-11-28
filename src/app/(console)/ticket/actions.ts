"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { canSeeTicket } from "@/lib/access";
import { transit, WorkflowError, createTicket } from "@/lib/workflow/engine";
import { readPhotosField } from "@/lib/workflow/photos";
import type { ActionName } from "@/lib/workflow/states";
import { TYPE_CONFIG } from "@/lib/workflow/types";
import type { Role, TicketType } from "@/lib/constants";

export interface ActionResult {
  ok?: boolean;
  error?: string;
}

export interface CreateResult extends ActionResult {
  id?: string;
}

/**
 * 通用建单：七类业务共用，表单字段来自 TYPE_CONFIG
 * 新增一种业务时只改配置，本函数无需改动
 */
export async function createTicketAction(
  _prev: CreateResult | null,
  formData: FormData
): Promise<CreateResult> {
  const user = await requireUser();
  const role = user.role as Role;
  const type = String(formData.get("type") ?? "") as TicketType;

  const cfg = TYPE_CONFIG[type];
  if (!cfg) return { error: "未知的业务类型" };
  if (!cfg.createRoles.includes(role)) {
    return { error: `当前角色不能发起「${cfg.label}」` };
  }

  const title = str(formData.get("title"));
  const desc = str(formData.get("desc"));
  if (!title) return { error: "请填写事项标题" };
  if (!desc) return { error: "请填写详细说明" };

  // 业务专属字段：按配置逐项校验
  const meta: Record<string, string> = {};
  for (const f of cfg.fields) {
    const v = str(formData.get(`f_${f.name}`));
    if (f.required && !v) return { error: `请填写「${f.label}」` };
    if (v) meta[f.name] = v;
  }

  const priority = str(formData.get("priority"));
  const allowedPriority = ["LOW", "NORMAL", "HIGH", "URGENT"];
  if (priority && !allowedPriority.includes(priority)) {
    return { error: "优先级取值非法" };
  }

  const photos = readPhotosField(formData.get("photos"));

  const zoneId = str(formData.get("zoneId"));

  try {
    const ticket = await createTicket(
      {
        type,
        title,
        desc,
        location: str(formData.get("location")),
        zoneId: zoneId || undefined,
        priority: priority || cfg.defaultPriority,
        sourceType: "SELF",
        meta,
        photos,
      },
      { id: user.id, role }
    );

    revalidatePath("/ticket");
    revalidatePath("/dashboard");
    revalidatePath("/zone-map");
    revalidatePath("/repair");
    revalidatePath("/complaint");
    revalidatePath("/safety");

    return { ok: true, id: ticket.id };
  } catch (e) {
    if (e instanceof WorkflowError) return { error: e.message };
    return { error: "提交失败，请稍后重试" };
  }
}

/** 通用流转：派单 / 开始处置 / 回复 / 转办 / 退回 / 归档 / 备注 */
export async function transitAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const user = await requireUser();
  const ticketId = String(formData.get("ticketId") ?? "");
  const action = String(formData.get("action") ?? "") as ActionName;

  const payload = {
    assigneeId: str(formData.get("assigneeId")),
    deptId: str(formData.get("deptId")),
    note: str(formData.get("note")),
    photos: readPhotosField(formData.get("photos")),
  };

  if (!ticketId || !action) return { error: "参数缺失" };

  // 数据级权限：看不见的工单不能操作（越权返回可读错误，不抛 404）
  if (!(await canSeeTicket(ticketId, user))) {
    return { error: "无权操作该工单" };
  }

  try {
    await transit(ticketId, action, { id: user.id, role: user.role as Role }, payload);
  } catch (e) {
    if (e instanceof WorkflowError) return { error: e.message };
    return { error: "操作失败，请稍后重试" };
  }

  revalidatePath(`/ticket/${ticketId}`);
  revalidatePath("/ticket");
  revalidatePath("/dashboard");
  revalidatePath("/zone-map");
  return { ok: true };
}

/** 评价并确认完成：闭环最后一环 */
export async function confirmWithFeedbackAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const user = await requireUser();
  const ticketId = String(formData.get("ticketId") ?? "");
  const rating = Number(formData.get("rating") ?? 0);
  const comment = str(formData.get("comment"));

  if (!ticketId) return { error: "参数缺失" };
  if (!rating || rating < 1 || rating > 5) return { error: "请先选择评分" };

  try {
    await transit(ticketId, "CONFIRM", { id: user.id, role: user.role as Role }, {
      note: comment || "已确认处理结果",
    });

    await prisma.feedback.upsert({
      where: { ticketId },
      create: { ticketId, rating, comment: comment || null },
      update: { rating, comment: comment || null },
    });
  } catch (e) {
    if (e instanceof WorkflowError) return { error: e.message };
    return { error: "操作失败，请稍后重试" };
  }

  revalidatePath(`/ticket/${ticketId}`);
  revalidatePath("/ticket");
  revalidatePath("/dashboard");
  revalidatePath("/zone-map");
  return { ok: true };
}

function str(v: FormDataEntryValue | null): string | undefined {
  if (v === null) return undefined;
  const s = String(v).trim();
  return s === "" ? undefined : s;
}
