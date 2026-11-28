"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Power } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { DEPT_TYPE, DEPT_TYPE_LABEL, type DeptType } from "@/lib/constants";
import type { ActionResult } from "@/lib/action-result";
import { createDeptAction, toggleDeptAction, updateDeptAction } from "./actions";

export interface DeptRow {
  id: string;
  name: string;
  type: string;
  active: boolean;
  users: number;
  openTickets: number;
}

const TYPE_BADGE: Record<string, string> = {
  PROPERTY: "bg-blue-50 text-blue-700",
  COMMUNITY: "bg-indigo-50 text-indigo-700",
  LOGISTICS: "bg-emerald-50 text-emerald-700",
  OTHER: "bg-slate-100 text-slate-600",
};

export function DeptAdmin({ depts }: { depts: DeptRow[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<DeptRow | null>(null);

  const [createState, createFormAction, createPending] = useActionState<
    ActionResult | null,
    FormData
  >(createDeptAction, null);
  const [editState, editFormAction, editPending] = useActionState<
    ActionResult | null,
    FormData
  >(updateDeptAction, null);

  useEffect(() => {
    if (createState?.ok) {
      setCreating(false);
      router.refresh();
    }
  }, [createState, router]);
  useEffect(() => {
    if (editState?.ok) {
      setEditing(null);
      router.refresh();
    }
  }, [editState, router]);

  const types = Object.keys(DEPT_TYPE) as DeptType[];

  return (
    <>
      <div className="flex items-center justify-between px-5 pb-3 pt-5">
        <h3 className="text-[15px] font-semibold text-slate-900">
          承接单位
          <span className="ml-2 text-xs font-normal text-slate-400">
            {depts.filter((d) => d.active).length} 启用 / 共 {depts.length} 个
          </span>
        </h3>
        <Button size="sm" variant="primary" onClick={() => setCreating(true)}>
          <Plus size={13} />
          新增部门
        </Button>
      </div>

      <TableWrap>
        <Table>
          <thead>
            <tr>
              <Th>部门名称</Th>
              <Th>性质</Th>
              <Th className="text-right">人员</Th>
              <Th className="text-right">未闭环工单</Th>
              <Th>状态</Th>
              <Th className="text-right">操作</Th>
            </tr>
          </thead>
          <tbody>
            {depts.map((d) => (
              <tr key={d.id} className="transition hover:bg-slate-50/70">
                <Td className="text-[13px] font-medium text-slate-900">{d.name}</Td>
                <Td>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] ${
                      TYPE_BADGE[d.type] ?? "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {DEPT_TYPE_LABEL[d.type as DeptType] ?? d.type}
                  </span>
                </Td>
                <Td className="tnum text-right text-xs text-slate-600">{d.users}</Td>
                <Td className="tnum text-right text-xs text-slate-600">{d.openTickets}</Td>
                <Td>
                  <span
                    className={
                      d.active
                        ? "rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-700"
                        : "rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500"
                    }
                  >
                    {d.active ? "启用" : "停用"}
                  </span>
                </Td>
                <Td>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing(d)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50"
                    >
                      <Pencil size={11} />
                      编辑
                    </button>
                    <form action={toggleDeptAction}>
                      <input type="hidden" name="id" value={d.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50"
                        title={d.active ? "停用后不再出现在派单下拉" : "恢复启用"}
                      >
                        <Power size={11} />
                        {d.active ? "停用" : "启用"}
                      </button>
                    </form>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </TableWrap>

      <p className="px-5 pb-4 pt-3 text-[11px] leading-relaxed text-slate-400">
        停用部门不删除历史数据：名下的历史工单仍能显示承接单位。停用前需先清空人员与未闭环工单，避免派单指向失效单位。
      </p>

      <Dialog open={creating} onOpenChange={setCreating}>
        {creating && (
          <DialogContent title="新增部门" desc="新增后即可在用户与派单中选择">
            <form action={createFormAction} className="space-y-3.5">
              <div>
                <Label htmlFor="d_name">
                  部门名称<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input id="d_name" name="name" required maxLength={20} placeholder="如：物业服务中心" />
              </div>
              <div>
                <Label htmlFor="d_type">
                  部门性质<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Select id="d_type" name="type" required defaultValue="PROPERTY">
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {DEPT_TYPE_LABEL[t]}
                    </option>
                  ))}
                </Select>
              </div>
              {createState?.error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
                  {createState.error}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setCreating(false)}>
                  取消
                </Button>
                <Button type="submit" variant="primary" disabled={createPending}>
                  {createPending && <Loader2 size={13} className="animate-spin" />}
                  创建
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <DialogContent title={`编辑「${editing.name}」`} desc="改名会同步到历史记录展示">
            <form action={editFormAction} className="space-y-3.5">
              <input type="hidden" name="id" value={editing.id} />
              <div>
                <Label htmlFor="ed_name">
                  部门名称<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input id="ed_name" name="name" required maxLength={20} defaultValue={editing.name} />
              </div>
              <div>
                <Label htmlFor="ed_type">部门性质</Label>
                <Select id="ed_type" name="type" defaultValue={editing.type}>
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {DEPT_TYPE_LABEL[t]}
                    </option>
                  ))}
                </Select>
              </div>
              {editState?.error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
                  {editState.error}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setEditing(null)}>
                  取消
                </Button>
                <Button type="submit" variant="primary" disabled={editPending}>
                  {editPending && <Loader2 size={13} className="animate-spin" />}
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
