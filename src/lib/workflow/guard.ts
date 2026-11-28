import type { Role, TicketStatus } from "@/lib/constants";
import { ACTIONS, type ActionName } from "./states";

/**
 * 流转校验（纯函数，不依赖数据库）
 * 单独拆出，客户端组件可直接引用做按钮预判。
 */

export class WorkflowError extends Error {
  constructor(
    message: string,
    public code = "INVALID_TRANSITION"
  ) {
    super(message);
    this.name = "WorkflowError";
  }
}

export interface Actor {
  id: string;
  role: Role;
  name?: string;
}

export interface TicketLike {
  id: string;
  status: string;
  creatorId: string;
  type: string;
  /**
   * 责任人。可选是刻意的：
   * - undefined = 调用方没提供这份数据（如只关状态/角色的轻量用例），跳过归属校验
   * - null     = 确实没有责任人（engine 从库里取出的真实值），按"待受理池"处理
   * 这样既能让客户端预判与服务端严格判定共存，也不会破坏已有的状态机用例。
   */
  assigneeId?: string | null;
  /** 承接部门，用于转办归属判断 */
  deptId?: string | null;
}

export function canTransit(
  ticket: TicketLike,
  action: ActionName,
  actor: Actor
): { ok: boolean; reason?: string } {
  const def = ACTIONS[action];
  if (!def) return { ok: false, reason: "未知操作" };

  const current = ticket.status as TicketStatus;

  if (def.from.length > 0 && !def.from.includes(current)) {
    return { ok: false, reason: `当前状态不允许执行「${def.label}」` };
  }

  if (!def.roles.includes(actor.role)) {
    return { ok: false, reason: `当前角色无权执行「${def.label}」` };
  }

  // 归属级校验：角色对了还得是"这一单的责任人"。
  // 只在 ticket.assigneeId 已知时生效（undefined = 调用方未提供，跳过）
  if (ticket.assigneeId !== undefined) {
    const assigned = ticket.assigneeId;

    // 处置类动作必须由责任人本人执行
    if (action === "START" || action === "REPLY") {
      if (assigned !== actor.id) {
        return {
          ok: false,
          reason: `只有该工单的责任人可执行「${def.label}」`,
        };
      }
    }

    // 转办 / 退回：物业只能动自己手上的单；社区处作为督办方不受限
    if ((action === "TRANSFER" || action === "RETURN") && actor.role === "PROPERTY") {
      if (typeof assigned === "string" && assigned !== actor.id) {
        return {
          ok: false,
          reason: `该工单属于其他责任人，无法执行「${def.label}」`,
        };
      }
    }
  }

  if (action === "CONFIRM") {
    const isCreator = ticket.creatorId === actor.id;
    const canProxy = actor.role === "COMMUNITY" || actor.role === "LEADER";
    if (!isCreator && !canProxy) {
      return { ok: false, reason: "只有发起人可以确认完成" };
    }
  }

  return { ok: true };
}
