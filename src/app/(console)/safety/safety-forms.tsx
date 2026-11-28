"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, NotebookPen, PencilLine } from "lucide-react";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { PhotoUpload } from "@/components/ui/photo-upload";
import { SAFETY_TYPE } from "@/lib/constants";
import {
  createSafetyRecordAction,
  saveSafetyPlanAction,
  type ActionResult,
} from "./actions";

/** 编制 / 修订年度安全工作方案 */
export function SafetyPlanEditor({
  plan,
  canEdit,
}: {
  plan: { title: string; year: number; content: string } | null;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    saveSafetyPlanAction,
    null
  );

  useEffect(() => {
    if (state?.ok) {
      setOpen(false);
      router.refresh();
    }
  }, [state, router]);

  if (!canEdit) return null;

  const thisYear = new Date().getFullYear();
  const years = [thisYear - 1, thisYear, thisYear + 1];

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <PencilLine size={13} />
        {plan ? "修订方案" : "编制方案"}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <DialogContent
            title={plan ? "修订安全工作方案" : "编制安全工作方案"}
            desc="同一年度只保留一份生效方案，新方案将自动替代旧年度版本"
            className="max-w-xl"
          >
            <form action={formAction} className="space-y-3.5">
              <div>
                <Label htmlFor="title">
                  方案名称<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input
                  id="title"
                  name="title"
                  required
                  defaultValue={plan?.title ?? `${thisYear} 年度校园安全工作实施方案`}
                />
              </div>

              <div>
                <Label htmlFor="year">
                  适用年度<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Select
                  id="year"
                  name="year"
                  defaultValue={String(plan?.year ?? thisYear)}
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y} 年
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="content">
                  方案内容<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Textarea
                  id="content"
                  name="content"
                  required
                  defaultValue={plan?.content ?? ""}
                  className="min-h-[140px]"
                  placeholder="写明工作目标、责任分工、重点任务与时间安排，如：每月开展一次消防通道集中清理，每季度组织一次应急疏散演练"
                />
              </div>

              {state?.error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
                  {state.error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setOpen(false)}>
                  取消
                </Button>
                <Button type="submit" variant="primary" disabled={pending}>
                  {pending && <Loader2 size={13} className="animate-spin" />}
                  保存方案
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

/** 登记一条安全工作开展记录 */
export function SafetyRecordForm({ hasPlan }: { hasPlan: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    createSafetyRecordAction,
    null
  );

  useEffect(() => {
    if (state?.ok) {
      setOpen(false);
      router.refresh();
    }
  }, [state, router]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <Button size="sm" variant="primary" disabled={!hasPlan} onClick={() => setOpen(true)}>
        <NotebookPen size={13} />
        登记工作记录
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <DialogContent
            title="登记安全工作记录"
            desc="记录宣传、排查、清理与演练的实际开展情况"
          >
            <form action={formAction} className="space-y-3.5">
              <div>
                <Label htmlFor="type">
                  工作类型<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Select id="type" name="type" required defaultValue="">
                  <option value="" disabled>
                    请选择
                  </option>
                  {SAFETY_TYPE.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="occurredAt">
                  开展日期<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input
                  id="occurredAt"
                  name="occurredAt"
                  type="date"
                  required
                  defaultValue={today}
                />
              </div>

              <div>
                <Label htmlFor="desc">
                  工作内容<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Textarea
                  id="desc"
                  name="desc"
                  required
                  placeholder="如：清理 1—3 号楼楼道堆物 12 处，现场劝导电动车进楼 5 起"
                />
              </div>

              <PhotoUpload label="现场照片（可选）" />

              {state?.error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
                  {state.error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setOpen(false)}>
                  取消
                </Button>
                <Button type="submit" variant="primary" disabled={pending}>
                  {pending && <Loader2 size={13} className="animate-spin" />}
                  提交登记
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
