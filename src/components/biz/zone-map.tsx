"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import { Dialog, DrawerContent } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/primitives";
import {
  LEVEL_COLOR,
  LEVEL_LABEL,
  STATUS_LABEL,
  STATUS_STYLE,
  type Level,
  type TicketStatus,
} from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";

export interface ZoneItem {
  name: string;
  category: string;
  score: number;
  fullScore: number;
  deduction: number;
  note: string | null;
}

export interface ZoneDatum {
  id: string;
  name: string;
  buildingName: string;
  orderNo: number;
  /** 停用片区仍要画出来（历史记录还要看），但置灰且不计入平均分与等级统计 */
  active: boolean;
  level: Level | null;
  score: number | null;
  lastInspectAt: string | null;
  items: ZoneItem[];
  history: Array<{ date: string; score: number; level: string }>;
  openIssues: number;
  issues: Array<{ id: string; title: string; status: string }>;
}

const CELL_W = 200;
const CELL_H = 118;
const GAP_X = 42;
const GAP_Y = 76;
const PAD = 26;

export function ZoneMap({
  zones,
  initialZoneId,
}: {
  zones: ZoneDatum[];
  initialZoneId?: string;
}) {
  const [selected, setSelected] = useState<ZoneDatum | null>(
    () => zones.find((z) => z.id === initialZoneId) ?? null
  );
  const [hover, setHover] = useState<string | null>(null);

  // 按楼宇两两分组（西在左、东在右）
  const groups = useMemo(() => {
    const sorted = [...zones].sort((a, b) => a.orderNo - b.orderNo);
    const out: ZoneDatum[][] = [];
    for (let i = 0; i < sorted.length; i += 2) {
      const pair = sorted.slice(i, i + 2);
      pair.sort((a, b) => (a.name.includes("西") ? -1 : 1));
      out.push(pair);
    }
    return out;
  }, [zones]);

  const cols = 3;
  const width = PAD * 2 + cols * CELL_W + (cols - 1) * GAP_X;
  const rows = Math.ceil(groups.length / cols);
  const height = PAD * 2 + rows * CELL_H + (rows - 1) * GAP_Y;

  return (
    <>
      <div className="relative overflow-hidden rounded-xl bg-white ring-1 ring-slate-200/70 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div>
            <p className="text-[13px] font-semibold text-slate-900">分区划片评价图</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              颜色为最近一次检查等级；带虚线边框的片区存在未闭环问题
            </p>
          </div>
          <div className="flex items-center gap-3">
            {(Object.keys(LEVEL_COLOR) as Level[]).map((lv) => (
              <span key={lv} className="flex items-center gap-1 text-[11px] text-slate-500">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-[3px]"
                  style={{ background: LEVEL_COLOR[lv] }}
                />
                {LEVEL_LABEL[lv]}
              </span>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto bg-[linear-gradient(#f8fafc_1px,transparent_1px),linear-gradient(90deg,#f8fafc_1px,transparent_1px)] bg-[size:22px_22px] p-4">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full min-w-[620px]"
            role="img"
            aria-label="校园分区划片评价图"
          >
            {groups.map((pair, gi) => {
              const col = gi % cols;
              const row = Math.floor(gi / cols);
              const x0 = PAD + col * (CELL_W + GAP_X);
              const y0 = PAD + row * (CELL_H + GAP_Y);
              const buildingName = pair[0]?.buildingName ?? "";

              return (
                <g key={buildingName || gi}>
                  {/* 楼宇名称 */}
                  <text
                    x={x0}
                    y={y0 - 9}
                    fontSize="11"
                    fill="#64748b"
                    fontWeight="500"
                  >
                    {buildingName}
                  </text>

                  {/* 楼宇外框 */}
                  <rect
                    x={x0}
                    y={y0}
                    width={CELL_W}
                    height={CELL_H}
                    rx="8"
                    fill="#fff"
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />

                  {pair.map((z, zi) => {
                    const w = CELL_W / 2;
                    const x = x0 + zi * w;
                    const color = z.active
                      ? z.level
                        ? LEVEL_COLOR[z.level]
                        : "#e2e8f0"
                      : "#cbd5e1";
                    const isHover = hover === z.id;
                    const label = z.name.replace(z.buildingName, "").replace(/^号?楼/, "") || z.name;

                    return (
                      <g
                        key={z.id}
                        onMouseEnter={() => setHover(z.id)}
                        onMouseLeave={() => setHover(null)}
                        onClick={() => setSelected(z)}
                        style={{ cursor: "pointer" }}
                      >
                        <rect
                          x={x + 4}
                          y={y0 + 4}
                          width={w - 8}
                          height={CELL_H - 8}
                          rx="6"
                          fill={color}
                          opacity={isHover ? 1 : 0.9}
                          stroke={z.openIssues > 0 ? "#dc2626" : "transparent"}
                          strokeWidth={z.openIssues > 0 ? 1.6 : 0}
                          strokeDasharray={z.openIssues > 0 ? "5 3" : undefined}
                          style={{ transition: "opacity .15s" }}
                        />
                        {/* 片区名 */}
                        <text
                          x={x + w / 2}
                          y={y0 + CELL_H / 2 - 8}
                          textAnchor="middle"
                          fontSize="11.5"
                          fill="#fff"
                          fontWeight="600"
                        >
                          {label}
                        </text>
                        {/* 分数 */}
                        <text
                          x={x + w / 2}
                          y={y0 + CELL_H / 2 + 10}
                          textAnchor="middle"
                          fontSize="16"
                          fill="#fff"
                          fontWeight="700"
                          opacity={0.95}
                        >
                          {z.score !== null ? z.score.toFixed(0) : "—"}
                        </text>
                        {/* 停用角标 */}
                        {!z.active && (
                          <text
                            x={x + w / 2}
                            y={y0 + CELL_H - 14}
                            textAnchor="middle"
                            fontSize="8.5"
                            fill="#475569"
                            fontWeight="500"
                          >
                            已停用
                          </text>
                        )}
                        {/* 未闭环问题数 */}
                        {z.openIssues > 0 && (
                          <g>
                            <circle cx={x + w - 16} cy={y0 + 16} r="8.5" fill="#fff" />
                            <text
                              x={x + w - 16}
                              y={y0 + 19.5}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#dc2626"
                              fontWeight="700"
                            >
                              {z.openIssues}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        {selected && (
          <DrawerContent
            title={selected.name}
            desc={`${selected.buildingName} · 最近检查 ${
              selected.lastInspectAt ? fmtDateTime(selected.lastInspectAt) : "无记录"
            }`}
          >
            <div className="space-y-5 p-5">
              {/* 得分概览 */}
              <div className="flex items-center gap-4">
                <div
                  className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl text-white"
                  style={{ background: selected.level ? LEVEL_COLOR[selected.level] : "#94a3b8" }}
                >
                  <span className="text-2xl font-bold leading-none tnum">
                    {selected.score !== null ? selected.score.toFixed(0) : "—"}
                  </span>
                  <span className="mt-1 text-[10px] opacity-90">
                    {selected.level ? LEVEL_LABEL[selected.level] : "未检查"}
                  </span>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-xs text-slate-500">
                    满分 100 分 · 本次共扣{" "}
                    <span className="font-medium text-slate-800">
                      {selected.items.reduce((s, i) => s + i.deduction, 0)} 分
                    </span>
                  </p>
                  {selected.history.length >= 2 && (
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      {selected.history[0].score >= selected.history[1].score ? (
                        <>
                          <TrendingUp size={12} className="text-emerald-600" />
                          <span className="text-emerald-600">较上次提升</span>
                        </>
                      ) : (
                        <>
                          <TrendingDown size={12} className="text-red-600" />
                          <span className="text-red-600">较上次下滑</span>
                        </>
                      )}
                      <span className="tnum">
                        {Math.abs(selected.history[0].score - selected.history[1].score).toFixed(1)} 分
                      </span>
                    </p>
                  )}
                  {selected.openIssues > 0 && (
                    <p className="flex items-center gap-1 text-xs text-red-600">
                      <AlertCircle size={12} />
                      {selected.openIssues} 个问题未闭环
                    </p>
                  )}
                </div>
              </div>

              {/* 历史趋势 */}
              {selected.history.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium text-slate-700">历史得分</p>
                  <div className="flex items-end gap-2">
                    {[...selected.history].reverse().map((h) => {
                      const hgt = Math.max(6, Math.round(((h.score ?? 0) / 100) * 56));
                      return (
                        <div key={h.date} className="flex flex-1 flex-col items-center gap-1">
                          <span className="text-[10px] tnum text-slate-500">
                            {h.score.toFixed(0)}
                          </span>
                          <div
                            className="w-full rounded-t"
                            style={{
                              height: hgt,
                              background: LEVEL_COLOR[(h.level as Level) ?? "C"],
                              opacity: 0.85,
                            }}
                          />
                          <span className="text-[9px] text-slate-400">
                            {h.date.slice(5, 10)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 扣分项 */}
              <div>
                <p className="mb-2 text-xs font-medium text-slate-700">检查明细</p>
                <div className="space-y-1.5">
                  {selected.items
                    .filter((i) => i.deduction > 0)
                    .map((i, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-red-50/60 px-2.5 py-2 ring-1 ring-red-100"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[12px] font-medium text-slate-800">{i.name}</p>
                          <span className="shrink-0 text-[11px] font-semibold text-red-600 tnum">
                            -{i.deduction}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-slate-500">{i.category}</p>
                        {i.note && <p className="mt-1 text-[10px] text-red-700/80">{i.note}</p>}
                      </div>
                    ))}
                  {selected.items.every((i) => i.deduction === 0) && (
                    <p className="rounded-lg bg-emerald-50 px-2.5 py-2 text-[11px] text-emerald-700">
                      本次检查无扣分项
                    </p>
                  )}
                </div>
              </div>

              {/* 未闭环问题 */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-700">未闭环问题</p>
                  {selected.issues.length > 0 && (
                    <Link
                      href={`/ticket?zoneId=${selected.id}`}
                      className="flex items-center gap-0.5 text-[11px] text-brand-600 hover:underline"
                    >
                      全部
                      <ArrowRight size={11} />
                    </Link>
                  )}
                </div>
                {selected.issues.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500">
                    该片区当前无未闭环问题
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {selected.issues.map((t) => (
                      <Link
                        key={t.id}
                        href={`/ticket/${t.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 ring-1 ring-slate-100 transition hover:bg-slate-50"
                      >
                        <span className="min-w-0 truncate text-[11.5px] text-slate-700">
                          {t.title}
                        </span>
                        <Badge className={STATUS_STYLE[t.status as TicketStatus] + " shrink-0"}>
                          {STATUS_LABEL[t.status as TicketStatus]}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </DrawerContent>
        )}
      </Dialog>
    </>
  );
}
