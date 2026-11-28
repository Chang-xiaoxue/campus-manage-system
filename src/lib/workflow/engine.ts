import { prisma } from "@/lib/db";
import type { Role, TicketStatus, TicketType } from "@/lib/constants";
import { ACTIONS, type ActionName } from "./states";
import { TYPE_CONFIG } from "./types";
import { WorkflowError, canTransit, type Actor } from "./guard";
import { sanitizePhotos, serializePhotos } from "./photos";

export { WorkflowError, canTransit };
export type { Actor };

/** 图片所处阶段：建单=整改前，回复=整改后，其余不带影像语义 */
function stageOf(action: ActionName): "BEFORE" | "AFTER" | "NONE" {
  if (action === "CREATE") return "BEFORE";
  if (action === "REPLY") return "AFTER";
  return "NONE";
}

export interface TransitPayload {
  assigneeId?: string;
  deptId?: string;
  note?: string;
  photos?: string[];
}

/**
 * 唯一流转入口：校验 → 更新状态 → 写日志 → 副作用
 * 任何非法流转都会在写库前被拦下。
 */
export async function transit(
  ticketId: string,
  action: ActionName,
  actor: Actor,
  payload: TransitPayload = {}
) {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new WorkflowError("工单不存在", "NOT_FOUND");

  const def = ACTIONS[action];

  // 1. 状态 + 角色校验
  const check = canTransit(ticket, action, actor);
  if (!check.ok) throw new WorkflowError(check.reason!);

  // 2. 必填校验
  for (const key of def.requires) {
    const val = (payload as Record<string, unknown>)[key];
    if (val === undefined || val === null || val === "") {
      throw new WorkflowError(`执行「${def.label}」缺少必填项：${key}`, "MISSING_FIELD");
    }
  }

  // 2.5 影像留痕：只认本系统上传的内部地址，外链一律不算
  const photos = sanitizePhotos(payload.photos ?? []);
  if (def.requirePhoto && photos.length === 0) {
    throw new WorkflowError(
      `执行「${def.label}」必须上传至少 1 张整改后照片，用于前后对比验收`,
      "PHOTO_REQUIRED"
    );
  }

  // 3. 计算变更
  const nextStatus = (def.to ?? ticket.status) as TicketStatus;
  const data: Record<string, unknown> = { status: nextStatus };

  if (action === "ASSIGN") {
    data.assigneeId = payload.assigneeId;
    if (payload.deptId) data.deptId = payload.deptId;
    if (!ticket.dueAt) {
      const cfg = TYPE_CONFIG[ticket.type as TicketType];
      const hours = cfg?.defaultSlaHours ?? 24;
      data.dueAt = new Date(Date.now() + hours * 3600 * 1000);
    }
  }

  if (action === "TRANSFER") {
    data.deptId = payload.deptId;
    data.assigneeId = null; // 转办后重新派单
  }

  if (action === "RETURN") {
    data.assigneeId = null;
  }

  if (nextStatus === "DONE") {
    data.closedAt = new Date();
  }

  // 4. 事务：更新 + 留痕
  const [, log] = await prisma.$transaction([
    prisma.ticket.update({ where: { id: ticketId }, data }),
    prisma.ticketLog.create({
      data: {
        ticketId,
        fromStatus: ticket.status,
        toStatus: nextStatus,
        action,
        note: payload.note ?? null,
        photos: photos.length ? JSON.stringify(photos) : null,
        stage: stageOf(action),
        actorId: actor.id,
      },
    }),
  ]);

  return { ticket: { ...ticket, ...data }, log };
}

/** 创建工单：统一入口，自动生成编号与时限 */
export async function createTicket(
  input: {
    type: TicketType;
    title: string;
    desc: string;
    location?: string;
    zoneId?: string;
    priority?: string;
    inspectId?: string;
    sourceType?: string;
    sourceId?: string;
    deptId?: string;
    /** 业务专属字段，按 TYPE_CONFIG[type].fields 收集 */
    meta?: Record<string, string>;
    /** 首图（提交时随工单落库到 CREATE 日志） */
    photos?: string[];
  },
  actor: Actor
) {
  const cfg = TYPE_CONFIG[input.type];
  if (!cfg) throw new WorkflowError("未知的业务类型");

  const code = await nextTicketCode();
  const dueAt = new Date(Date.now() + cfg.defaultSlaHours * 3600 * 1000);

  const ticket = await prisma.ticket.create({
    data: {
      code,
      type: input.type,
      title: input.title,
      desc: input.desc,
      location: input.location ?? null,
      zoneId: input.zoneId ?? null,
      priority: input.priority ?? cfg.defaultPriority,
      status: "PENDING",
      sourceType: input.sourceType ?? "SELF",
      sourceId: input.sourceId ?? null,
      inspectId: input.inspectId ?? null,
      deptId: input.deptId ?? null,
      meta:
        input.meta && Object.keys(input.meta).length > 0
          ? JSON.stringify(input.meta)
          : null,
      creatorId: actor.id,
      dueAt,
      logs: {
        create: {
          toStatus: "PENDING",
          action: "CREATE",
          note: "工单已提交，等待受理",
          photos: serializePhotos(input.photos),
          stage: "BEFORE",
          actorId: actor.id,
        },
      },
    },
  });

  return ticket;
}

/** 生成当日流水编号 T20261128-0001 */
async function nextTicketCode() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const day = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  const prefix = `T${day}-`;
  const count = await prisma.ticket.count({
    where: { code: { startsWith: prefix } },
  });
  return `${prefix}${String(count + 1).padStart(4, "0")}`;
}
