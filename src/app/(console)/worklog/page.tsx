import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { workLogFilterWhere } from "@/lib/filters";
import { pageSlice, parseListQuery, withQuery } from "@/lib/query";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/ui/toolbar";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  Table,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import { WORKLOG_CATEGORY } from "@/lib/constants";
import { fmtDate } from "@/lib/utils";
import { WorkLogForm } from "./worklog-form";

export const dynamic = "force-dynamic";

export default async function WorkLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole("PROPERTY", "COMMUNITY");
  const sp = await searchParams;
  const q = parseListQuery(sp, { pageSize: 20 });

  const filter = workLogFilterWhere(q);

  const [logs, total, counts] = await Promise.all([
    prisma.workLog.findMany({
      where: filter,
      ...pageSlice(q),
      orderBy: { occurredAt: "desc" },
      include: { user: true },
    }),
    prisma.workLog.count({ where: filter }),
    // 分类计数不随筛选变化，否则卡片会跟着搜索一起抖动
    prisma.workLog.groupBy({ by: ["category"], _count: { _all: true } }),
  ]);

  const countMap = Object.fromEntries(counts.map((c) => [c.category, c._count._all]));
  const all = Object.values(countMap).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">日常工作登记</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            用于登记不属于工单范畴的日常工作，如现场勘查、矛盾调解、电梯更新、接洽来访
          </p>
        </div>
        <WorkLogForm />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-slate-500">全部</p>
            <p className="mt-0.5 text-xl font-semibold tnum text-slate-900">{all}</p>
          </CardContent>
        </Card>
        {WORKLOG_CATEGORY.map((c) => (
          <Card key={c}>
            <CardContent className="p-3.5">
              <p className="text-[11px] text-slate-500">{c}</p>
              <p className="mt-0.5 text-xl font-semibold tnum text-slate-900">
                {countMap[c] ?? 0}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>
            登记台账
            <span className="ml-2 text-xs font-normal text-slate-400">共 {total} 条</span>
          </CardTitle>
        </CardHeader>

        <FilterBar
          action="/worklog"
          q={q.q}
          qPlaceholder="搜索工作内容"
          selects={[
            {
              name: "status",
              value: q.status,
              options: [
                { value: "", label: "全部类别" },
                ...WORKLOG_CATEGORY.map((c) => ({ value: c, label: c })),
              ],
            },
          ]}
          from={q.from}
          to={q.to}
          exportHref={withQuery("/api/export/worklog", q)}
        />

        <CardContent className="p-0">
          {logs.length === 0 ? (
            <Empty title="暂无登记记录" desc="点击右上角「登记工作」开始，或换个筛选条件" />
          ) : (
            <TableWrap>
              <Table>
                <thead>
                  <tr>
                    <Th>日期</Th>
                    <Th>类别</Th>
                    <Th>内容</Th>
                    <Th>照片</Th>
                    <Th>登记人</Th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id} className="transition hover:bg-slate-50/70">
                      <Td className="whitespace-nowrap text-xs text-slate-500 tnum">
                        {fmtDate(l.occurredAt)}
                      </Td>
                      <Td>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                          {l.category}
                        </span>
                      </Td>
                      <Td className="text-[13px] text-slate-700">{l.content}</Td>
                      <Td>
                        <Photos photos={l.photos} />
                      </Td>
                      <Td className="whitespace-nowrap text-xs text-slate-500">{l.user.name}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          )}
        </CardContent>

        <Pagination
          page={q.page}
          total={total}
          pageSize={q.pageSize}
          hrefForPage={(p) => withQuery("/worklog", q, { page: p })}
        />
      </Card>
    </div>
  );
}

function Photos({ photos }: { photos: string | null }) {
  if (!photos) return <span className="text-xs text-slate-300">—</span>;

  let urls: string[] = [];
  try {
    const parsed = JSON.parse(photos);
    if (Array.isArray(parsed)) urls = parsed.filter((x) => typeof x === "string");
  } catch {
    return <span className="text-xs text-slate-300">—</span>;
  }
  if (urls.length === 0) return <span className="text-xs text-slate-300">—</span>;

  return (
    <div className="flex gap-1">
      {urls.slice(0, 3).map((u) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={u}
          src={u}
          alt="现场照片"
          className="h-8 w-8 rounded object-cover ring-1 ring-slate-200"
        />
      ))}
      {urls.length > 3 && (
        <span className="self-center text-[10px] text-slate-400">+{urls.length - 3}</span>
      )}
    </div>
  );
}
