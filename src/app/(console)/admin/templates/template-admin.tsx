"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Loader2, Pencil, Plus, Power, Trash2 } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Table,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { ActionResult } from "@/lib/action-result";
import {
  createTemplateAction,
  deleteTemplateAction,
  toggleTemplateAction,
  updateTemplateAction,
} from "./actions";

export interface TemplateRow {
  id: string;
  name: string;
  version: number;
  active: boolean;
  itemCount: number;
  inspectCount: number;
}

const smallBtn =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50";
const dangerBtn =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-red-600 ring-1 ring-red-200 transition hover:bg-red-50";

export function TemplateAdmin({
  templates,
  canDelete,
}: {
  templates: TemplateRow[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<TemplateRow | "new" | null>(null);

  const [createState, createFormAction, createPending] = useActionState<
    ActionResult | null,
    FormData
  >(createTemplateAction, null);
  const [editState, editFormAction, editPending] = useActionState<
    ActionResult | null,
    FormData
  >(updateTemplateAction, null);

  useEffect(() => {
    if (createState?.ok || editState?.ok) {
      setOpen(null);
      router.refresh();
    }
  }, [createState, editState, router]);

  const editing = open && open !== "new" ? open : null;
  const pending = editing ? editPending : createPending;

  return (
    <>
      <div className="flex items-center justify-between px-5 pb-3 pt-5">
        <h3 className="text-[15px] font-semibold text-slate-900">
          检查表模板
          <span className="ml-2 text-xs font-normal text-slate-400">
            发起检查时自动使用「启用中 + 版本最高」的一套
          </span>
        </h3>
        <Button size="sm" variant="primary" onClick={() => setOpen("new")}>
          <Plus size={13} />
          新增模板
        </Button>
      </div>

      <TableWrap>
        <Table>
          <thead>
            <tr>
              <Th>模板名称</Th>
              <Th className="w-20">版本</Th>
              <Th className="text-right">检查项</Th>
              <Th className="text-right">已用次数</Th>
              <Th>状态</Th>
              <Th className="text-right">操作</Th>
            </tr>
          </thead>
          <tbody>
            {templates.map((t) => (
              <tr key={t.id} className="transition hover:bg-slate-50/70">
                <Td>
                  <Link
                    href={`/admin/templates/${t.id}`}
                    className="group inline-flex items-center gap-0.5 text-[13px] font-medium text-slate-900 hover:text-brand-700"
                  >
                    {t.name}
                    <ChevronRight
                      size={12}
                      className="text-slate-300 group-hover:text-brand-500"
                    />
                  </Link>
                </Td>
                <Td className="text-xs text-slate-500 tnum">v{t.version}</Td>
                <Td className="tnum text-right text-xs text-slate-600">{t.itemCount}</Td>
                <Td className="tnum text-right text-xs text-slate-600">{t.inspectCount}</Td>
                <Td>
                  <span
                    className={
                      t.active
                        ? "rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-700"
                        : "rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500"
                    }
                  >
                    {t.active ? "启用" : "停用"}
                  </span>
                </Td>
                <Td>
                  <div className="flex items-center justify-end gap-1.5">
                    <Link href={`/admin/templates/${t.id}`} className={smallBtn}>
                      检查项
                    </Link>
                    <button type="button" onClick={() => setOpen(t)} className={smallBtn}>
                      <Pencil size={11} />
                      编辑
                    </button>
                    <form action={toggleTemplateAction}>
                      <input type="hidden" name="id" value={t.id} />
                      <button type="submit" className={smallBtn}>
                        <Power size={11} />
                        {t.active ? "停用" : "启用"}
                      </button>
                    </form>
                    {canDelete && (
                      <form
                        action={deleteTemplateAction}
                        onSubmit={(e) => {
                          if (
                            !window.confirm(
                              `确认删除「${t.name}」v${t.version}？检查项会一并删除，不可撤销。`
                            )
                          )
                            e.preventDefault();
                        }}
                      >
                        <input type="hidden" name="id" value={t.id} />
                        <button type="submit" className={dangerBtn}>
                          <Trash2 size={11} />
                          删除
                        </button>
                      </form>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
            {templates.length === 0 && (
              <tr>
                <Td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                  还没有检查表，先新增一套
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
      </TableWrap>

      <p className="px-5 pb-4 pt-3 text-[11px] leading-relaxed text-slate-400">
        分值口径调整请新建一个版本：已提交的检查把分数落在自己的记录里，但改了模板分值会让新旧记录不可比。
      </p>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <DialogContent
            title={editing ? `编辑「${editing.name}」` : "新增检查表模板"}
            desc="名称 + 版本号唯一；同一套表的修订用版本号区分，不覆盖旧的"
          >
            <form
              action={editing ? editFormAction : createFormAction}
              className="space-y-3.5"
              key={editing?.id ?? "new-template"}
            >
              {editing && <input type="hidden" name="id" value={editing.id} />}
              <div>
                <Label htmlFor="t_name">
                  模板名称<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input
                  id="t_name"
                  name="name"
                  required
                  maxLength={30}
                  defaultValue={editing?.name ?? ""}
                  placeholder="如：物业服务月度检查表"
                />
              </div>
              <div>
                <Label htmlFor="t_version">版本号</Label>
                <Input
                  id="t_version"
                  name="version"
                  type="number"
                  min={1}
                  max={99}
                  defaultValue={editing?.version ?? 1}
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
