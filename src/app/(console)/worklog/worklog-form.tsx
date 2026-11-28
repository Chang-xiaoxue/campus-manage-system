"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { PhotoUpload } from "@/components/ui/photo-upload";
import { WORKLOG_CATEGORY } from "@/lib/constants";
import { createWorkLogAction, type ActionResult } from "./actions";

export function WorkLogForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    createWorkLogAction,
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
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus size={14} />
        登记工作
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <DialogContent
            title="登记日常工作"
            desc="用于记录不属于工单范畴的事务，登记后进入个人与部门台账"
          >
            <form action={formAction} className="space-y-3.5">
              <div>
                <Label htmlFor="category">
                  工作类别<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Select id="category" name="category" required defaultValue="">
                  <option value="" disabled>
                    请选择
                  </option>
                  {WORKLOG_CATEGORY.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="occurredAt">
                  发生日期<span className="ml-0.5 text-red-500">*</span>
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
                <Label htmlFor="content">
                  工作内容<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Textarea
                  id="content"
                  name="content"
                  required
                  placeholder="如：到 2 号楼现场查看外墙渗水情况，与住户约定上门维修时间"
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
