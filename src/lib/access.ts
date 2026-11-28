import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { Role } from "@/lib/constants";

/**
 * 数据级权限（唯一真源）
 *
 * 设计要点：列表用 `xxxVisibleWhere()` 拼查询，详情页用 `assertXxxVisible()`
 * 做断言——两者共用同一份 where，从根上避免"列表拦住了、详情页忘了拦"。
 *
 * 四色分片图 / 大屏 / 片区评价明细刻意不走这里：片区评价结果本身
 * 就是督促整改的公开信息，对所有角色全量可见。
 *
 * 本文件依赖 prisma，只能被服务端组件 / Server Action 引用。
 */

export interface UserLike {
  id: string;
  role: Role | string;
  deptId?: string | null;
}

/** 不存在的部门 id 哨兵，保证 `deptId: null` 不会意外匹配到全部 */
const NO_DEPT = "__none__";

/**
 * 工单可见范围
 *
 * - 师生：只看自己发起的
 * - 物业：派给自己的 + 自己发起的 + 待受理池（不看见就没法派单）+ 本部门的
 * - 社区处 / 领导：全部（"只读"由动作权限约束，不靠可见性收紧）
 */
export function ticketVisibleWhere(u: UserLike): Prisma.TicketWhereInput {
  switch (u.role) {
    case "STAFF":
      return { creatorId: u.id };
    case "PROPERTY":
      return {
        OR: [
          { assigneeId: u.id },
          { creatorId: u.id },
          { status: "PENDING" },
          { deptId: u.deptId ?? NO_DEPT },
        ],
      };
    default:
      return {};
  }
}

/**
 * 检查记录可见范围
 * 草稿只有检查人自己看得到；已提交的对三个业务角色全量开放
 * （与片区评价公开一致，师生在页面上已被 requireRole 挡住）
 */
export function inspectVisibleWhere(u: UserLike): Prisma.InspectWhereInput {
  if (u.role === "STAFF") return { id: NO_DEPT }; // 永远不匹配
  return {
    OR: [{ status: { in: ["SUBMITTED", "REVIEWED"] } }, { inspectorId: u.id }],
  };
}

/** 详情页断言：不可见时直接 404，不泄露"这单是否存在" */
export async function assertTicketVisible(ticketId: string, u: UserLike): Promise<void> {
  const n = await prisma.ticket.count({
    where: { id: ticketId, AND: ticketVisibleWhere(u) },
  });
  if (n === 0) notFound();
}

export async function assertInspectVisible(inspectId: string, u: UserLike): Promise<void> {
  const n = await prisma.inspect.count({
    where: { id: inspectId, AND: inspectVisibleWhere(u) },
  });
  if (n === 0) notFound();
}

/** 动作类（Server Action）用：返回布尔，由调用方转成可读错误，不抛 404 */
export async function canSeeTicket(ticketId: string, u: UserLike): Promise<boolean> {
  const n = await prisma.ticket.count({
    where: { id: ticketId, AND: ticketVisibleWhere(u) },
  });
  return n > 0;
}

/** 检查草稿的写权限：只有检查人本人，且必须是草稿状态 */
export function canEditInspect(
  inspect: { inspectorId: string; status: string },
  u: UserLike
): { ok: boolean; reason?: string } {
  if (inspect.status !== "DRAFT") {
    return { ok: false, reason: "该检查已提交，不能再修改" };
  }
  if (inspect.inspectorId !== u.id) {
    return { ok: false, reason: "只有本次检查的检查人可以提交评分" };
  }
  if (!["COMMUNITY", "PROPERTY", "LEADER"].includes(String(u.role))) {
    return { ok: false, reason: "当前角色无检查权限" };
  }
  return { ok: true };
}
