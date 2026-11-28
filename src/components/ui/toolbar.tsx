import { Search, Download } from "lucide-react";
import { Button, Input, Select } from "@/components/ui/primitives";

/**
 * 筛选栏：纯 GET 表单，不需要 JS 也能用。
 * 提交后自动丢掉 page 参数（回到第 1 页），其余筛选用 hidden 保持。
 */
export function FilterBar({
  action,
  q,
  qPlaceholder = "搜索关键字",
  selects = [],
  from,
  to,
  hidden = {},
  exportHref,
}: {
  action: string;
  q?: string;
  qPlaceholder?: string;
  selects?: Array<{
    name: string;
    value?: string;
    options: Array<{ value: string; label: string }>;
  }>;
  from?: string;
  to?: string;
  hidden?: Record<string, string | undefined>;
  exportHref?: string;
}) {
  return (
    <form
      action={action}
      method="get"
      className="flex flex-wrap items-end gap-2 border-b border-slate-100 bg-slate-50/50 px-5 py-3"
    >
      {Object.entries(hidden).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null
      )}

      <div className="relative min-w-[180px] flex-1">
        <Search
          size={13}
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder={qPlaceholder}
          className="h-8 pl-7 text-xs"
        />
      </div>

      {selects.map((s) => (
        <Select
          key={s.name}
          name={s.name}
          defaultValue={s.value ?? ""}
          className="h-8 w-auto min-w-[110px] text-xs"
        >
          {s.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      ))}

      <Input
        type="date"
        name="from"
        defaultValue={from ?? ""}
        className="h-8 w-[132px] text-xs"
        title="开始日期"
      />
      <Input
        type="date"
        name="to"
        defaultValue={to ?? ""}
        className="h-8 w-[132px] text-xs"
        title="结束日期"
      />

      <Button type="submit" size="sm" variant="primary">
        筛选
      </Button>

      {exportHref && (
        <a href={exportHref} download>
          <Button type="button" size="sm" variant="default">
            <Download size={13} />
            导出 CSV
          </Button>
        </a>
      )}
    </form>
  );
}
