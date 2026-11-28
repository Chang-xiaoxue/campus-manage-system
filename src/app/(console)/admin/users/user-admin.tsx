"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Pencil, Plus, Power, X } from "lucide-react";
import {
  Badge,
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
import { ROLE_LABEL, ROLE_SHORT, type Role } from "@/lib/constants";
import type { ActionResult } from "@/lib/action-result";
import {
  createUserAction,
  resetPasswordAction,
  toggleUserAction,
  updateUserAction,
} from "./actions";

const ROLE_BADGE: Record<Role, string> = {
  STAFF: "bg-slate-100 text-slate-600 ring-slate-200",
  PROPERTY: "bg-blue-50 text-blue-700 ring-blue-200",
  COMMUNITY: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  LEADER: "bg-amber-50 text-amber-700 ring-amber-200",
};

export interface AdminUser {
  id: string;
  name: string;
  phone: string;
  role: string;
  title: string | null;
  active: boolean;
  deptId: string | null;
  deptName: string | null;
}

export interface DeptOption {
  id: string;
  name: string;
  active: boolean;
}

function ErrorLine({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
      {msg}
    </p>
  );
}

export function UserAdmin({
  users,
  depts,
  canManageLeader,
}: {
  users: AdminUser[];
  depts: DeptOption[];
  canManageLeader: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);

  const [createState, createFormAction, createPending] = useActionState<
    ActionResult | null,
    FormData
  >(createUserAction, null);
  const [editState, editFormAction, editPending] = useActionState<
    ActionResult | null,
    FormData
  >(updateUserAction, null);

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

  const activeDepts = depts.filter((d) => d.active);
  const roleOptions = (Object.keys(ROLE_LABEL) as Role[]).filter(
    (r) => r !== "LEADER" || canManageLeader
  );

  return (
    <>
      {createState?.message && !creating && (
        <div className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50 px-5 py-2.5 text-xs text-emerald-800">
          {createState.message}
          <button onClick={() => router.refresh()} className="text-emerald-600">
            <X size={13} />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between px-5 pb-3 pt-5">
        <h3 className="text-[15px] font-semibold text-slate-900">
          用户列表
          <span className="ml-2 text-xs font-normal text-slate-400">
            在岗 {users.filter((u) => u.active).length} / 共 {users.length} 人
          </span>
        </h3>
        <Button size="sm" variant="primary" onClick={() => setCreating(true)}>
          <Plus size={13} />
          新增用户
        </Button>
      </div>

      <TableWrap>
        <Table>
          <thead>
            <tr>
              <Th>姓名</Th>
              <Th>角色</Th>
              <Th>职务</Th>
              <Th>所属部门</Th>
              <Th>手机号</Th>
              <Th>状态</Th>
              <Th className="text-right">操作</Th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="transition hover:bg-slate-50/70">
                <Td className="text-[13px] font-medium text-slate-900">{u.name}</Td>
                <Td>
                  <Badge className={ROLE_BADGE[u.role as Role]}>
                    {ROLE_SHORT[u.role as Role]}
                  </Badge>
                </Td>
                <Td className="text-xs text-slate-600">{u.title ?? "—"}</Td>
                <Td className="text-xs text-slate-500">{u.deptName ?? "—"}</Td>
                <Td className="text-xs text-slate-500 tnum">{u.phone}</Td>
                <Td>
                  <span
                    className={
                      u.active
                        ? "rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-700"
                        : "rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500"
                    }
                  >
                    {u.active ? "在岗" : "停用"}
                  </span>
                </Td>
                <Td>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing(u)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50"
                      title="编辑资料与角色"
                    >
                      <Pencil size={11} />
                      编辑
                    </button>
                    <form action={toggleUserAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50"
                        title={u.active ? "停用账号（历史记录保留）" : "恢复账号"}
                      >
                        <Power size={11} />
                        {u.active ? "停用" : "启用"}
                      </button>
                    </form>
                    <form action={resetPasswordAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50"
                        title="重置密码为 123456"
                      >
                        <KeyRound size={11} />
                        重置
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
        账号不做物理删除：工单、检查与日志都挂着经办人外键，删账号会让历史记录失去责任人。离岗人员请用「停用」。
      </p>

      {/* 新增 */}
      <Dialog open={creating} onOpenChange={setCreating}>
        {creating && (
          <DialogContent title="新增平台用户" desc="新增后账号立即可用，用手机号登录">
            <form action={createFormAction} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="u_name">
                    姓名<span className="ml-0.5 text-red-500">*</span>
                  </Label>
                  <Input id="u_name" name="name" required maxLength={20} placeholder="如：周敏" />
                </div>
                <div>
                  <Label htmlFor="u_phone">
                    手机号（登录账号）<span className="ml-0.5 text-red-500">*</span>
                  </Label>
                  <Input
                    id="u_phone"
                    name="phone"
                    required
                    inputMode="numeric"
                    maxLength={11}
                    placeholder="11 位手机号"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="u_role">
                    角色<span className="ml-0.5 text-red-500">*</span>
                  </Label>
                  <Select id="u_role" name="role" required defaultValue="PROPERTY">
                    {roleOptions.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABEL[r]}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="u_dept">所属部门</Label>
                  <Select id="u_dept" name="deptId" defaultValue="">
                    <option value="">暂不指定</option>
                    {activeDepts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="u_title">职务</Label>
                <Input
                  id="u_title"
                  name="title"
                  maxLength={30}
                  placeholder="如：物业主管 / 水电维修工"
                />
              </div>

              <div>
                <Label htmlFor="u_password">初始密码</Label>
                <Input
                  id="u_password"
                  name="password"
                  maxLength={64}
                  placeholder="留空则默认 123456"
                  autoComplete="new-password"
                />
              </div>

              <ErrorLine msg={createState?.error} />

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setCreating(false)}>
                  取消
                </Button>
                <Button type="submit" variant="primary" disabled={createPending}>
                  {createPending && <Loader2 size={13} className="animate-spin" />}
                  创建账号
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>

      {/* 编辑 */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <DialogContent
            title={`编辑「${editing.name}」`}
            desc={`登录账号 ${editing.phone} 不可修改；调整角色会立即改变该账号可见范围`}
          >
            <form action={editFormAction} className="space-y-3.5">
              <input type="hidden" name="id" value={editing.id} />

              <div>
                <Label htmlFor="e_name">
                  姓名<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input
                  id="e_name"
                  name="name"
                  required
                  maxLength={20}
                  defaultValue={editing.name}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="e_role">角色</Label>
                  <Select id="e_role" name="role" defaultValue={editing.role}>
                    {roleOptions
                      .concat(
                        // 编辑领导时，若当前操作者不是领导，仍需把他的原角色显示出来
                        editing.role === "LEADER" && !roleOptions.includes("LEADER")
                          ? ["LEADER" as Role]
                          : []
                      )
                      .map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABEL[r]}
                        </option>
                      ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="e_dept">所属部门</Label>
                  <Select id="e_dept" name="deptId" defaultValue={editing.deptId ?? ""}>
                    <option value="">暂不指定</option>
                    {depts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                        {d.active ? "" : "（已停用）"}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="e_title">职务</Label>
                <Input
                  id="e_title"
                  name="title"
                  maxLength={30}
                  defaultValue={editing.title ?? ""}
                  placeholder="如：物业主管"
                />
              </div>

              <ErrorLine msg={editState?.error} />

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
