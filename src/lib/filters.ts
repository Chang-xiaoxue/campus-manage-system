import type { Prisma } from "@prisma/client";
import { dateRange, type ListQuery } from "./query";

/**
 * 筛选条件：只负责"用户勾了什么"，不含权限。
 * 权限由 lib/access.ts 负责，两者在页面里用 AND 组合。
 */

/** 工单通用筛选（报修/投诉/安全检查共用） */
export function ticketFilterWhere(q: ListQuery): Prisma.TicketWhereInput {
  const where: Prisma.TicketWhereInput = {};

  if (q.status) where.status = q.status;
  if (q.type) where.type = q.type;
  if (q.zoneId) where.zoneId = q.zoneId;

  if (q.mine) {
    // 由调用方补 creatorId / assigneeId 口径，这里不处理
  }

  const range = dateRange(q.from, q.to);
  if (range) where.createdAt = range;

  if (q.q) {
    // SQLite 下 Prisma 的 contains 默认大小写不敏感；
    // 换 PostgreSQL 时需补 mode: "insensitive"
    where.OR = [
      { title: { contains: q.q } },
      { code: { contains: q.q } },
      { desc: { contains: q.q } },
      { location: { contains: q.q } },
    ];
  }

  return where;
}

/** 检查记录筛选 */
export function inspectFilterWhere(q: ListQuery): Prisma.InspectWhereInput {
  const where: Prisma.InspectWhereInput = {};

  if (q.zoneId) where.zoneId = q.zoneId;
  if (q.level) {
    where.level = q.level;
  }
  if (q.status) where.status = q.status;

  const range = dateRange(q.from, q.to);
  if (range) where.startedAt = range;

  if (q.q) {
    where.OR = [
      { zone: { name: { contains: q.q } } },
      { remark: { contains: q.q } },
    ];
  }

  return where;
}

/** 日常工作筛选 */
export function workLogFilterWhere(q: ListQuery): Prisma.WorkLogWhereInput {
  const where: Prisma.WorkLogWhereInput = {};

  if (q.status) where.category = q.status; // 该页把"类别"复用 status 参数
  const range = dateRange(q.from, q.to);
  if (range) where.occurredAt = range;

  if (q.q) where.content = { contains: q.q };

  return where;
}

/** 安全检查记录筛选（按类型） */
export function safetyFilterWhere(q: ListQuery): Prisma.SafetyRecordWhereInput {
  const where: Prisma.SafetyRecordWhereInput = {};
  if (q.status) where.type = q.status;
  const range = dateRange(q.from, q.to);
  if (range) where.occurredAt = range;
  if (q.q) where.desc = { contains: q.q };
  return where;
}
