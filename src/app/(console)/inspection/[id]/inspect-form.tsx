"use client";

import { useActionState, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button, Input, Label, Textarea } from "@/components/ui/primitives";
import { PhotoUpload } from "@/components/ui/photo-upload";
import { submitInspectionAction, type ActionResult } from "../actions";
import { calcLevel, gapToNext, scoreSummary } from "@/lib/score";
import { LEVEL_COLOR, LEVEL_LABEL, type Level } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface InspectItemDef {
  id: string;
  name: string;
  category: string;
  fullScore: number;
  weight: number;
  criteria: string | null;
}

interface ScoreState {
  score: number;
  note: string;
}

export function InspectForm({
  inspectId,
  items,
  initial,
  readonly,
}: {
  inspectId: string;
  items: InspectItemDef[];
  initial: Array<{ itemId: string; score: number; note: string | null }>;
  readonly: boolean;
}) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    submitInspectionAction,
    null
  );

  const [scores, setScores] = useState<Record<string, ScoreState>>(() => {
    const map: Record<string, ScoreState> = {};
    for (const i of items) {
      const found = initial.find((x) => x.itemId === i.id);
      map[i.id] = { score: found?.score ?? i.fullScore, note: found?.note ?? "" };
    }
    return map;
  });

  const total = useMemo(() => {
    let gained = 0;
    let max = 0;
    for (const i of items) {
      const s = scores[i.id]?.score ?? i.fullScore;
      gained += s * i.weight;
      max += i.fullScore * i.weight;
    }
    return max > 0 ? Math.round((gained / max) * 1000) / 10 : 0;
  }, [scores, items]);

  const level = calcLevel(total) as Level;
  const gap = gapToNext(total);

  const groups = useMemo(() => {
    const acc: Record<string, InspectItemDef[]> = {};
    for (const i of items) {
      (acc[i.category] ??= []).push(i);
    }
    return acc;
  }, [items]);

  const payload = items.map((i) => ({
    itemId: i.id,
    score: scores[i.id]?.score ?? i.fullScore,
    note: scores[i.id]?.note ?? "",
  }));

  const setScore = (id: string, value: number, fullScore: number) => {
    const v = Math.max(0, Math.min(fullScore, Number.isFinite(value) ? value : fullScore));
    setScores((prev) => ({ ...prev, [id]: { ...prev[id], score: v } }));
  };

  const setNote = (id: string, note: string) => {
    setScores((prev) => ({ ...prev, [id]: { ...prev[id], note } }));
  };

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="inspectId" value={inspectId} />
      <input type="hidden" name="scores" value={JSON.stringify(payload)} />

      {/* 实时总分 */}
      <div className="sticky top-14 z-10 -mx-1 flex items-center gap-4 rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200 shadow-card">
        <div
          className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg text-white"
          style={{ background: LEVEL_COLOR[level] }}
        >
          <span className="text-lg font-bold leading-none tnum">{total}</span>
          <span className="mt-0.5 text-[10px] opacity-90">{LEVEL_LABEL[level]}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-slate-800">{scoreSummary(total)}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {gap
              ? `距「${LEVEL_LABEL[gap.next]}」还差 ${gap.gap} 分`
              : "已达优秀等级，注意保持"}
          </p>
        </div>
        {!readonly && (
          <Button type="submit" variant="primary" disabled={pending} className="shrink-0">
            {pending && <Loader2 size={13} className="animate-spin" />}
            提交并生成整改单
          </Button>
        )}
      </div>

      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-700 ring-1 ring-red-100">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700 ring-1 ring-emerald-100">
          检查已提交，扣分项已生成整改工单，四色图已更新。
        </p>
      )}

      {Object.entries(groups).map(([category, list]) => (
        <div key={category} className="overflow-hidden rounded-xl bg-white ring-1 ring-slate-200/70 shadow-card">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-4 py-2.5">
            <p className="text-[13px] font-semibold text-slate-800">{category}</p>
            <p className="text-[11px] text-slate-400">{list.length} 项</p>
          </div>
          <div className="divide-y divide-slate-100">
            {list.map((item) => {
              const cur = scores[item.id] ?? { score: item.fullScore, note: "" };
              const deduction = Math.round((item.fullScore - cur.score) * 10) / 10;
              const bad = deduction > 0;
              return (
                <div
                  key={item.id}
                  className={cn("px-4 py-3 transition", bad && "bg-red-50/30")}
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-slate-800">{item.name}</p>
                      {item.criteria && (
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                          评分标准：{item.criteria}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Input
                        type="number"
                        min={0}
                        max={item.fullScore}
                        step={0.5}
                        value={cur.score}
                        disabled={readonly}
                        onChange={(e) => setScore(item.id, Number(e.target.value), item.fullScore)}
                        className="h-8 w-16 text-center tnum"
                      />
                      <span className="text-[11px] text-slate-400">/ {item.fullScore}</span>
                      {bad && (
                        <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700 tnum">
                          -{deduction}
                        </span>
                      )}
                    </div>
                  </div>

                  {bad && (
                    <div className="mt-2 pl-0">
                      <Label className="mb-1 text-[11px] text-red-700">
                        扣分说明<span className="ml-0.5">*</span>
                      </Label>
                      <Textarea
                        value={cur.note}
                        disabled={readonly}
                        onChange={(e) => setNote(item.id, e.target.value)}
                        placeholder="写明扣分原因与现场情况，将作为整改依据"
                        className="min-h-[56px] text-xs ring-red-200 focus:ring-red-400/40"
                      />
                      {!readonly && (
                        <div className="mt-2">
                          <PhotoUpload
                            name={`photos_${item.id}`}
                            label="现场照片（必传 1 张）"
                            max={3}
                            hint="扣分项必须留存现场影像，将随整改单一起下发给物业"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {!readonly && (
        <div className="flex justify-end">
          <Button type="submit" variant="primary" size="lg" disabled={pending}>
            {pending && <Loader2 size={14} className="animate-spin" />}
            提交检查并生成整改单
          </Button>
        </div>
      )}
    </form>
  );
}
