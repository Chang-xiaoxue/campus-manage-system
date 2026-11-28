"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button, Label, Select, Textarea } from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { PhotoUpload } from "@/components/ui/photo-upload";
import { transitAction, type ActionResult } from "@/app/(console)/ticket/actions";
import { ACTIONS, actionsForStatus, type ActionName } from "@/lib/workflow/states";
import { canTransit } from "@/lib/workflow/guard";
import type { Role } from "@/lib/constants";

interface Props {
  ticket: {
    id: string;
    status: string;
    creatorId: string;
    type: string;
    assigneeId: string | null;
  };
  actor: { id: string; role: Role };
  assignees: Array<{ id: string; name: string; title: string | null }>;
  depts: Array<{ id: string; name: string }>;
}

/** 工单操作面板：按状态与角色动态给出可用动作 */
export function TicketActionPanel({ ticket, actor, assignees, depts }: Props) {
  const [open, setOpen] = useState<ActionName | null>(null);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    transitAction,
    null
  );

  useEffect(() => {
    if (state?.ok) setOpen(null);
  }, [state]);

  const available = actionsForStatus(ticket.status as never)
    .filter((a) => a !== "CREATE")
    .filter((a) => canTransit(ticket, a, actor).ok);

  if (available.length === 0) {
    return (
      <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500">
        当前状态下你没有可执行的操作。若有疑问可联系社区服务中心。
      </p>
    );
  }

  const def = open ? ACTIONS[open] : null;
  const needsAssignee = def?.requires.includes("assigneeId");
  const needsDept = def?.requires.includes("deptId");
  const needsNote = def?.requires.includes("note");

  return (
    <div className="space-y-2">
      {available.map((a) => {
        const d = ACTIONS[a];
        return (
          <Button
            key={a}
            variant={d.tone === "primary" ? "primary" : d.tone === "danger" ? "danger" : d.tone === "success" ? "success" : "default"}
            className="w-full justify-center"
            onClick={() => setOpen(a)}
          >
            {d.label}
          </Button>
        );
      })}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        {open && def && (
          <DialogContent
            title={def.label}
            desc={describe(open)}
          >
            <form action={formAction} className="space-y-3.5">
              <input type="hidden" name="ticketId" value={ticket.id} />
              <input type="hidden" name="action" value={open} />

              {needsAssignee && (
                <div>
                  <Label htmlFor="assigneeId">指派责任人</Label>
                  <Select id="assigneeId" name="assigneeId" required defaultValue="">
                    <option value="" disabled>
                      请选择处理人
                    </option>
                    {assignees.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                        {a.title ? ` · ${a.title}` : ""}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              {needsDept && (
                <div>
                  <Label htmlFor="deptId">转办至</Label>
                  <Select id="deptId" name="deptId" required defaultValue="">
                    <option value="" disabled>
                      请选择承接部门
                    </option>
                    {depts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div>
                <Label htmlFor="note">
                  {open === "RETURN" ? "退回原因" : open === "REPLY" ? "处理说明" : "说明"}
                  {needsNote && <span className="ml-0.5 text-red-500">*</span>}
                </Label>
                <Textarea
                  id="note"
                  name="note"
                  required={needsNote}
                  placeholder={
                    open === "REPLY"
                      ? "说明处置过程与结果，便于发起人确认，例如：已清理完毕，现场已恢复畅通"
                      : open === "RETURN"
                        ? "说明退回原因，例如：该问题属室外公共区域，应由社区处承接"
                        : "可补充说明"
                  }
                />
                {open === "RETURN" && (
                  <p className="mt-1 text-[11px] text-amber-600">
                    退回后工单回到「待受理」，需重新派单。
                  </p>
                )}
              </div>

              {(open === "REPLY" || open === "COMMENT") && (
                <PhotoUpload
                  label={open === "REPLY" ? "整改后照片（必传 1 张）" : "补充照片（可选）"}
                  hint={
                    open === "REPLY"
                      ? "没有影像的「已完成」无法验收，请拍摄处置后的现场"
                      : "可上传与本次说明相关的照片"
                  }
                />
              )}

              {state?.error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
                  {state.error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setOpen(null)}>
                  取消
                </Button>
                <Button type="submit" variant="primary" disabled={pending}>
                  {pending && <Loader2 size={13} className="animate-spin" />}
                  确认{def.label}
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function describe(a: ActionName) {
  const map: Partial<Record<ActionName, string>> = {
    ASSIGN: "选择责任人并生成处理时限，工单进入处置流程",
    START: "确认已现场核实，进入处置阶段",
    REPLY: "提交处置结果，工单转为待确认，由发起人评价",
    TRANSFER: "移交其他部门承接，工单回到已派单状态",
    RETURN: "退回工单并说明原因，需重新派单",
    ARCHIVE: "归档已完成工单，归档后不可再流转",
    COMMENT: "仅记录补充说明，不改变工单状态",
  };
  return map[a] ?? "";
}
