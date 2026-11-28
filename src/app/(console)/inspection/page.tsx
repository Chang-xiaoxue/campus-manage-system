import Link from "next/link";
import { Play } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { inspectVisibleWhere } from "@/lib/access";
import { inspectFilterWhere } from "@/lib/filters";
import { pageSlice, parseListQuery, withQuery } from "@/lib/query";
import { startInspectionAction } from "./actions";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/ui/toolbar";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import { LEVEL_COLOR, LEVEL_LABEL, type Level } from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function InspectionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("COMMUNITY", "PROPERTY", "LEADER");
  const sp = await searchParams;
  const q = parseListQuery(sp, { pageSize: 20 });

  const visibility = inspectVisibleWhere(user);
  const filter = { AND: [visibility, inspectFilterWhere(q)] };

  const [zones, inspections, total] = await Promise.all([
    prisma.zone.findMany({
      include: { building: true },
      orderBy: [{ name: "asc" }],
    }),
    prisma.inspect.findMany({
      where: filter,
      ...pageSlice(q),
      orderBy: [{ startedAt: "desc" }],
      include: {
        zone: true,
        inspector: true,
        _count: { select: { issues: true } },
      },
    }),
    prisma.inspect.count({ where: filter }),
  ]);

  const zonesSorted = [...zones].sort((a, b) =>
    a.building.orderNo === b.building.orderNo
      ? a.name.localeCompare(b.name)
      : a.building.orderNo - b.building.orderNo
  );
  // 停用片区不进「开始检查」下拉；筛选器仍列全部，方便回查历史
  const activeZones = zonesSorted.filter((z) => z.active);

  const canInspect = ["COMMUNITY", "PROPERTY", "LEADER"].includes(user.role);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">检查评价</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          按片区打分 → 自动定级 → 扣分项生成整改工单 → 四色图实时更新
        </p>
      </div>

      {sp?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-700 ring-1 ring-red-100">
          {String(sp.error)}
        </p>
      )}

      {canInspect && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>开始一次检查</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                选择片区后进入打分页，评分项自动预填满分，按实际情况扣分
              </p>
            </div>
          </CardHeader>
          <CardContent>
            <form action={startInspectionAction} className="flex flex-wrap items-end gap-2.5">
              <div className="min-w-[220px] flex-1">
                <Select name="zoneId" required defaultValue="" disabled={activeZones.length === 0}>
                  <option value="" disabled>
                    {activeZones.length === 0 ? "暂无启用片区，请先到后台添加" : "请选择要检查的片区"}
                  </option>
                  {activeZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.building.name} · {z.name}
                    </option>
                  ))}
                </Select>
              </div>
              <Button type="submit" variant="primary" disabled={activeZones.length === 0}>
                <Play size={14} />
                开始检查
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>
            检查记录
            <span className="ml-2 text-xs font-normal text-slate-400">共 {total} 次</span>
          </CardTitle>
        </CardHeader>

        <FilterBar
          action="/inspection"
          q={q.q}
          qPlaceholder="搜索片区 / 备注"
          selects={[
            {
              name: "zoneId",
              value: q.zoneId,
              options: [
                { value: "", label: "全部片区" },
                ...zonesSorted.map((z) => ({ value: z.id, label: z.name })),
              ],
            },
            {
              name: "level",
              value: q.level,
              options: [
                { value: "", label: "全部等级" },
                { value: "A", label: "A 优秀" },
                { value: "B", label: "B 良好" },
                { value: "C", label: "C 一般" },
                { value: "D", label: "D 差" },
              ],
            },
          ]}
          from={q.from}
          to={q.to}
          exportHref={withQuery("/api/export/inspection", q)}
        />

        <CardContent className="p-0">
          {inspections.length === 0 ? (
            <Empty title="暂无检查记录" desc="换个筛选条件，或选择片区开始第一次检查" />
          ) : (
            <TableWrap>
              <Table>
                <thead>
                  <tr>
                    <Th>片区</Th>
                    <Th>检查人</Th>
                    <Th>提交时间</Th>
                    <Th>得分</Th>
                    <Th>等级</Th>
                    <Th>整改单</Th>
                    <Th>状态</Th>
                  </tr>
                </thead>
                <tbody>
                  {inspections.map((i) => (
                    <tr key={i.id} className="transition hover:bg-slate-50/70">
                      <Td>
                        <Link
                          href={`/inspection/${i.id}`}
                          className="text-[13px] font-medium text-slate-900 hover:text-brand-700"
                        >
                          {i.zone.name}
                        </Link>
                      </Td>
                      <Td className="whitespace-nowrap text-xs text-slate-500">
                        {i.inspector.name}
                      </Td>
                      <Td className="whitespace-nowrap text-xs text-slate-500">
                        {i.submittedAt ? fmtDateTime(i.submittedAt) : "—"}
                      </Td>
                      <Td className="tnum text-[13px] font-medium text-slate-800">
                        {i.status === "DRAFT" ? "—" : i.totalScore.toFixed(1)}
                      </Td>
                      <Td>
                        {i.level ? (
                          <Badge
                            className="text-white ring-transparent"
                            style={{ background: LEVEL_COLOR[i.level as Level] }}
                          >
                            {LEVEL_LABEL[i.level as Level]}
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </Td>
                      <Td className="text-xs text-slate-500 tnum">{i._count.issues}</Td>
                      <Td>
                        <span className="text-xs text-slate-500">
                          {i.status === "DRAFT" ? "待提交" : i.status === "REVIEWED" ? "已复核" : "已提交"}
                        </span>
                      </Td>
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
          hrefForPage={(p) => withQuery("/inspection", q, { page: p })}
        />
      </Card>
    </div>
  );
}
