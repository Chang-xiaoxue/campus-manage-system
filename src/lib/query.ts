/**
 * 列表查询参数：解析、切片、URL 拼装
 * 纯函数，无 prisma 依赖，服务端组件直接用。
 */

export type SortKey = "new" | "old" | "due" | "priority";

export interface ListQuery {
  page: number;
  pageSize: number;
  /** 关键字：编号 / 标题 / 描述 / 位置 */
  q?: string;
  status?: string;
  type?: string;
  zoneId?: string;
  level?: string;
  from?: string;
  to?: string;
  sort?: SortKey;
  /** 只看与我相关 */
  mine?: boolean;
}

export type SearchParams = Record<string, string | string[] | undefined>;

const PAGE_SIZE_DEFAULT = 20;
const PAGE_SIZE_MAX = 100;

function one(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  const t = s?.trim();
  return t ? t : undefined;
}

export function parseListQuery(
  sp: SearchParams,
  def: Partial<ListQuery> = {}
): ListQuery {
  const pageSize = Math.min(
    PAGE_SIZE_MAX,
    Math.max(1, Number(one(sp.pageSize) ?? def.pageSize ?? PAGE_SIZE_DEFAULT) || PAGE_SIZE_DEFAULT)
  );
  const page = Math.max(1, Number(one(sp.page) ?? 1) || 1);

  return {
    page,
    pageSize,
    q: one(sp.q),
    status: one(sp.status),
    type: one(sp.type),
    zoneId: one(sp.zoneId),
    level: one(sp.level),
    from: one(sp.from),
    to: one(sp.to),
    sort: (one(sp.sort) as SortKey) ?? def.sort ?? "new",
    mine: one(sp.mine) === "1",
  };
}

export function pageSlice(q: ListQuery): { skip: number; take: number } {
  return { skip: (q.page - 1) * q.pageSize, take: q.pageSize };
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** 生成链接：保留当前筛选，只改指定参数；传 undefined 表示删除该参数 */
export function withQuery(
  base: string,
  current: ListQuery,
  patch: Partial<ListQuery> = {}
): string {
  const merged: ListQuery = { ...current, ...patch };

  const p = new URLSearchParams();
  if (merged.q) p.set("q", merged.q);
  if (merged.status) p.set("status", merged.status);
  if (merged.type) p.set("type", merged.type);
  if (merged.zoneId) p.set("zoneId", merged.zoneId);
  if (merged.level) p.set("level", merged.level);
  if (merged.from) p.set("from", merged.from);
  if (merged.to) p.set("to", merged.to);
  if (merged.sort && merged.sort !== "new") p.set("sort", merged.sort);
  if (merged.mine) p.set("mine", "1");
  if (merged.pageSize !== PAGE_SIZE_DEFAULT) p.set("pageSize", String(merged.pageSize));
  // 翻页时若回到第 1 页则不写 page，URL 更干净
  if (merged.page > 1) p.set("page", String(merged.page));

  const qs = p.toString();
  return qs ? `${base}?${qs}` : base;
}

/**
 * 日期范围：`to` 取次日 0 点，保证"到今天"包含今天整天
 * 返回给 prisma 的 { gte, lt }
 */
export function dateRange(
  from?: string,
  to?: string
): { gte?: Date; lt?: Date } | undefined {
  if (!from && !to) return undefined;

  const out: { gte?: Date; lt?: Date } = {};

  if (from) {
    const d = new Date(`${from}T00:00:00`);
    if (!Number.isNaN(d.getTime())) out.gte = d;
  }
  if (to) {
    const d = new Date(`${to}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      d.setDate(d.getDate() + 1);
      out.lt = d;
    }
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

/** 排序键 → prisma orderBy（priority 不走数据库，见下） */
export function sortToOrderBy(
  sort: SortKey | undefined,
  field = "createdAt"
): Array<Record<string, "asc" | "desc">> {
  switch (sort) {
    case "old":
      return [{ [field]: "asc" }];
    case "due":
      return [{ dueAt: "asc" }, { createdAt: "desc" }];
    default:
      return [{ [field]: "desc" }];
  }
}

/**
 * 优先级排序：SQLite 里 LOW/NORMAL/HIGH/URGENT 的字典序不等于业务序，
 * 所以只能在单页内内存排序（页面上会标注"当前页内排序"）。
 */
export const PRIORITY_ORDER: Record<string, number> = {
  URGENT: 0,
  HIGH: 1,
  NORMAL: 2,
  LOW: 3,
};
