import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 服务端分页。不要加 "use client"：
 * hrefForPage 是函数 prop，跨到客户端会序列化失败。
 */
export function Pagination({
  page,
  total,
  pageSize,
  hrefForPage,
  className,
}: {
  page: number;
  total: number;
  pageSize: number;
  hrefForPage: (p: number) => string;
  className?: string;
}) {
  const count = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  // 页码窗口：当前 ±2
  const start = Math.max(1, Math.min(page - 2, count - 4));
  const end = Math.min(count, start + 4);
  const pages: number[] = [];
  for (let i = start; i <= end; i++) pages.push(i);

  const linkCls =
    "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50";
  const disabledCls = "opacity-40 pointer-events-none";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3",
        className
      )}
    >
      <p className="text-xs text-slate-500">
        共 <span className="tnum font-medium text-slate-700">{total}</span> 条 · 第{" "}
        <span className="tnum">{page}</span>/<span className="tnum">{count}</span> 页
      </p>

      <div className="flex items-center gap-1.5">
        <Link
          href={hrefForPage(page - 1)}
          className={cn(linkCls, page <= 1 && disabledCls)}
          aria-disabled={page <= 1}
        >
          <ChevronLeft size={13} />
        </Link>

        {start > 1 && (
          <>
            <Link href={hrefForPage(1)} className={linkCls}>
              1
            </Link>
            {start > 2 && <span className="px-1 text-xs text-slate-300">…</span>}
          </>
        )}

        {pages.map((p) => (
          <Link
            key={p}
            href={hrefForPage(p)}
            className={cn(
              linkCls,
              p === page && "bg-slate-900 text-white ring-slate-900 hover:bg-slate-900"
            )}
          >
            {p}
          </Link>
        ))}

        {end < count && (
          <>
            {end < count - 1 && <span className="px-1 text-xs text-slate-300">…</span>}
            <Link href={hrefForPage(count)} className={linkCls}>
              {count}
            </Link>
          </>
        )}

        <Link
          href={hrefForPage(page + 1)}
          className={cn(linkCls, page >= count && disabledCls)}
          aria-disabled={page >= count}
        >
          <ChevronRight size={13} />
        </Link>
      </div>
    </div>
  );
}
