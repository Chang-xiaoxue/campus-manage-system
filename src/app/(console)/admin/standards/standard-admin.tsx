"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Power, Trash2 } from "lucide-react";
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
import { STANDARD_MODULE } from "@/lib/constants";
import type { ActionResult } from "@/lib/action-result";
import {
  createStandardAction,
  deleteStandardAction,
  toggleStandardAction,
  updateStandardAction,
} from "./actions";
import { fmtDate } from "@/lib/utils";

export interface StandardRow {
  id: string;
  module: string;
  title: string;
  content: string;
  effectiveAt: Date | null;
  active: boolean;
}

const smallBtn =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50";
const dangerBtn =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-red-600 ring-1 ring-red-200 transition hover:bg-red-50";

export function StandardAdmin({ items }: { items: StandardRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<StandardRow | "new" | null>(null);

  const [createState, createFormAction, createPending] = useActionState<
    ActionResult | null,
    FormData
  >(createStandardAction, null);
  const [editState, editFormAction, editPending] = useActionState<
    ActionResult | null,
    FormData
  >(updateStandardAction, null);

  useEffect(() => {
    if (createState?.ok || editState?.ok) {
      setOpen(null);
      router.refresh();
    }
  }, [createState, editState, router]);

  const editing = open && open !== "new" ? open : null;
  const pending = editing ? editPending : createPending;

  const dateValue = (d: Date | null) => {
    if (!d) return "";
    const date = new Date(d);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
  };

  return (
    <>
      <div className="flex items-center justify-between px-5 pb-3 pt-5">
        <h3 className="text-[15px] font-semibold text-slate-900">
          公示条目
          <span className="ml-2 text-xs font-normal text-slate-400">
            {items.filter((i) => i.active).length} 条有效 / 共 {items.length} 条
          </span>
        </h3>
        <Button size="sm" variant="primary" onClick={() => setOpen("new")}>
          <Plus size={13} />
          新增条目
        </Button>
      </div>

      <TableWrap>
        <Table>
          <thead>
            <tr>
              <Th className="w-24">版块</Th>
              <Th className="w-48">标题</Th>
              <Th>内容</Th>
              <Th className="w-28">生效日期</Th>
              <Th className="w-16">状态</Th>
              <Th className="text-right">操作</Th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="transition hover:bg-slate-50/70">
                <Td>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                    {i.module}
                  </span>
                </Td>
                <Td className="text-[13px] font-medium text-slate-900">{i.title}</Td>
                <Td className="max-w-[420px] text-xs leading-relaxed text-slate-500">
                  <span className="line-clamp-2">{i.content}</span>
                </Td>
                <Td className="whitespace-nowrap text-xs text-slate-500">
                  {i.effectiveAt ? fmtDate(i.effectiveAt) : "—"}
                </Td>
                <Td>
                  <span
                    className={
                      i.active
                        ? "rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-700"
                        : "rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500"
                    }
                  >
                    {i.active ? "公示" : "下线"}
                  </span>
                </Td>
                <Td>
                  <div className="flex items-center justify-end gap-1.5">
                    <button type="button" onClick={() => setOpen(i)} className={smallBtn}>
                      <Pencil size={11} />
                      编辑
                    </button>
                    <form action={toggleStandardAction}>
                      <input type="hidden" name="id" value={i.id} />
                      <button type="submit" className={smallBtn}>
                        <Power size={11} />
                        {i.active ? "下线" : "上线"}
                      </button>
                    </form>
                    <form
                      action={deleteStandardAction}
                      onSubmit={(e) => {
                        if (!window.confirm(`确认删除「${i.title}」？`)) e.preventDefault();
                      }}
                    >
                      <input type="hidden" name="id" value={i.id} />
                      <button type="submit" className={dangerBtn}>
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
                <Td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                  还没有公示内容
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
      </TableWrap>

      <p className="px-5 pb-4 pt-3 text-[11px] leading-relaxed text-slate-400">
        「下线」只是不再在师生端展示，条目本身保留。想让某条临时停用又不想丢内容，用下线而不是删除。
      </p>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <DialogContent
            title={editing ? `编辑「${editing.title}」` : "新增公示条目"}
            desc="这些内容会直接出现在师生端的「维修标准」页面"
            className="max-w-xl"
          >
            <form
              action={editing ? editFormAction : createFormAction}
              className="space-y-3.5"
              key={editing?.id ?? "new-standard"}
            >
              {editing && <input type="hidden" name="id" value={editing.id} />}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="s_module">
                    版块<span className="ml-0.5 text-red-500">*</span>
                  </Label>
                  <Select
                    id="s_module"
                    name="module"
                    required
                    defaultValue={editing?.module ?? STANDARD_MODULE[0]}
                  >
                    {STANDARD_MODULE.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="s_effective">生效日期</Label>
                  <Input
                    id="s_effective"
                    name="effectiveAt"
                    type="date"
                    defaultValue={dateValue(editing?.effectiveAt ?? null)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="s_title">
                  标题<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input
                  id="s_title"
                  name="title"
                  required
                  maxLength={40}
                  defaultValue={editing?.title ?? ""}
                  placeholder="如：室内零星维修范围"
                />
              </div>

              <div>
                <Label htmlFor="s_content">
                  内容<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Textarea
                  id="s_content"
                  name="content"
                  required
                  maxLength={2000}
                  defaultValue={editing?.content ?? ""}
                  placeholder="写清范围、时限、由谁承接"
                  className="min-h-[120px] text-xs"
                />
              </div>

              {(editing ? editState?.error : createState?.error) && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
                  {editing ? editState?.error : createState?.error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setOpen(null)}>
                  取消
                </Button>
                <Button type="submit" variant="primary" disabled={pending}>
                  {pending && <Loader2 size={13} className="animate-spin" />}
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
