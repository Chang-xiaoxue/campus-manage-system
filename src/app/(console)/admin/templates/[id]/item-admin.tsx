"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Select,
  Table,
  TableWrap,
  Td,
  Textarea,
  Th,
} from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { INSPECT_CATEGORY } from "@/lib/constants";
import type { ActionResult } from "@/lib/action-result";
import { createItemAction, deleteItemAction, updateItemAction } from "./actions";

export interface ItemRow {
  id: string;
  category: string;
  name: string;
  weight: number;
  fullScore: number;
  criteria: string | null;
  scoreCount: number;
}

const smallBtn =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50";
const dangerBtn =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-red-600 ring-1 ring-red-200 transition hover:bg-red-50";

export function ItemAdmin({
  templateId,
  items,
  lockedReason,
}: {
  templateId: string;
  items: ItemRow[];
  /** 模板已被使用时的提示；非空则分值口径只读 */
  lockedReason: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<ItemRow | "new" | null>(null);

  const [createState, createFormAction, createPending] = useActionState<
    ActionResult | null,
    FormData
  >(createItemAction, null);
  const [editState, editFormAction, editPending] = useActionState<
    ActionResult | null,
    FormData
  >(updateItemAction, null);

  useEffect(() => {
    if (createState?.ok || editState?.ok) {
      setOpen(null);
      router.refresh();
    }
  }, [createState, editState, router]);

  const editing = open && open !== "new" ? open : null;
  // 新建时永远可以自由填分值；编辑时若模板已被使用则锁死
  const scoreLocked = !!editing && !!lockedReason;

  const totalWeight = items.reduce((s, i) => s + i.fullScore * i.weight, 0);

  return (
    <>
      <div className="flex items-center justify-between px-5 pb-3 pt-5">
        <h3 className="text-[15px] font-semibold text-slate-900">
          检查项
          <span className="ml-2 text-xs font-normal text-slate-400">
            {items.length} 项 · 加权满分合计 {totalWeight.toFixed(1)}
          </span>
        </h3>
        <Button size="sm" variant="primary" onClick={() => setOpen("new")}>
          <Plus size={13} />
          新增检查项
        </Button>
      </div>

      <TableWrap>
        <Table>
          <thead>
            <tr>
              <Th className="w-24">分类</Th>
              <Th>检查项</Th>
              <Th className="w-16 text-right">权重</Th>
              <Th className="w-16 text-right">满分</Th>
              <Th>评分标准</Th>
              <Th className="w-24 text-right">已打分</Th>
              <Th className="text-right">操作</Th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="transition hover:bg-slate-50/70">
                <Td>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                    {i.category}
                  </span>
                </Td>
                <Td className="text-[13px] font-medium text-slate-900">{i.name}</Td>
                <Td className="tnum text-right text-xs text-slate-600">{i.weight}</Td>
                <Td className="tnum text-right text-xs text-slate-600">{i.fullScore}</Td>
                <Td className="max-w-[280px] text-xs leading-relaxed text-slate-500">
                  {i.criteria ?? "—"}
                </Td>
                <Td className="tnum text-right text-xs text-slate-500">{i.scoreCount}</Td>
                <Td>
                  <div className="flex items-center justify-end gap-1.5">
                    <button type="button" onClick={() => setOpen(i)} className={smallBtn}>
                      <Pencil size={11} />
                      编辑
                    </button>
                    <form
                      action={deleteItemAction}
                      onSubmit={(e) => {
                        if (i.scoreCount > 0) {
                          window.alert("该检查项已被检查打分，不能删除。");
                          e.preventDefault();
                          return;
                        }
                        if (!window.confirm(`确认删除检查项「${i.name}」？`)) e.preventDefault();
                      }}
                    >
                      <input type="hidden" name="id" value={i.id} />
                      <input type="hidden" name="templateId" value={templateId} />
                      <button
                        type="submit"
                        className={i.scoreCount > 0 ? `${dangerBtn} opacity-40` : dangerBtn}
                      >
                        <Trash2 size={11} />
                        删除
                      </button>
                    </form>
                  </div>
                </Td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <Td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                  这套表还没有检查项，点右上角添加
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
      </TableWrap>

      <p className="px-5 pb-4 pt-3 text-[11px] leading-relaxed text-slate-400">
        总分 = Σ(得分 × 权重) ÷ Σ(满分 × 权重) × 100，所以权重影响的是「这一项在总分里占多大比重」，不是直接加减分。
      </p>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <DialogContent
            title={editing ? `编辑「${editing.name}」` : "新增检查项"}
            desc={
              scoreLocked
                ? "该模板已被检查使用，名称与评分标准可改，满分与权重保持只读"
                : "扣分时检查人必须填现场说明并拍照，这里只定义口径"
            }
          >
            <form
              action={editing ? editFormAction : createFormAction}
              className="space-y-3.5"
              key={editing?.id ?? "new-item"}
            >
              <input type="hidden" name="templateId" value={templateId} />
              {editing && <input type="hidden" name="id" value={editing.id} />}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="i_category">
                    分类<span className="ml-0.5 text-red-500">*</span>
                  </Label>
                  <Select
                    id="i_category"
                    name="category"
                    required
                    defaultValue={editing?.category ?? INSPECT_CATEGORY[0]}
                  >
                    {INSPECT_CATEGORY.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="i_name">
                    检查项名称<span className="ml-0.5 text-red-500">*</span>
                  </Label>
                  <Input
                    id="i_name"
                    name="name"
                    required
                    maxLength={40}
                    defaultValue={editing?.name ?? ""}
                    placeholder="如：楼道地面无杂物"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="i_weight">权重</Label>
                  <Input
                    id="i_weight"
                    name="weight"
                    type="number"
                    step="0.1"
                    min={0.1}
                    max={10}
                    readOnly={scoreLocked}
                    defaultValue={editing?.weight ?? 1}
                    className={scoreLocked ? "bg-slate-50 text-slate-400" : undefined}
                  />
                </div>
                <div>
                  <Label htmlFor="i_full">满分</Label>
                  <Input
                    id="i_full"
                    name="fullScore"
                    type="number"
                    step="0.5"
                    min={1}
                    max={100}
                    readOnly={scoreLocked}
                    defaultValue={editing?.fullScore ?? 10}
                    className={scoreLocked ? "bg-slate-50 text-slate-400" : undefined}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="i_criteria">评分标准</Label>
                <Textarea
                  id="i_criteria"
                  name="criteria"
                  maxLength={200}
                  defaultValue={editing?.criteria ?? ""}
                  placeholder="如：地面无积水、无散落垃圾，发现一处扣 2 分"
                  className="min-h-[64px] text-xs"
                />
              </div>

              {scoreLocked && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800 ring-1 ring-amber-100">
                  {lockedReason}
                </p>
              )}

              {(editing ? editState?.error : createState?.error) && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
                  {editing ? editState?.error : createState?.error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setOpen(null)}>
                  取消
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={editing ? editPending : createPending}
                >
                  {(editing ? editPending : createPending) && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  保存
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
