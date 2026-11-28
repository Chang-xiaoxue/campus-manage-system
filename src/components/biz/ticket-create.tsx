"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { PhotoUpload } from "@/components/ui/photo-upload";
import {
  createTicketAction,
  type CreateResult,
} from "@/app/(console)/ticket/actions";
import { TYPE_CONFIG } from "@/lib/workflow/types";
import {
  PRIORITY,
  PRIORITY_LABEL,
  type Priority,
  type TicketType,
} from "@/lib/constants";

export interface ZoneOption {
  id: string;
  name: string;
  buildingName: string;
}

/**
 * 通用建单面板：字段由 TYPE_CONFIG 驱动
 * 新增业务类型时不需要改这个组件
 */
export function TicketCreate({
  type,
  zones,
  trigger,
  defaultZoneId,
}: {
  type: TicketType;
  zones: ZoneOption[];
  trigger?: string;
  defaultZoneId?: string;
}) {
  const cfg = TYPE_CONFIG[type];
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<CreateResult | null, FormData>(
    createTicketAction,
    null
  );

  useEffect(() => {
    if (state?.ok && state.id) {
      setOpen(false);
      router.push(`/ticket/${state.id}`);
    }
  }, [state, router]);

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus size={14} />
        {trigger ?? `新建${cfg.label}`}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <DialogContent
            title={`新建${cfg.label}`}
            desc={cfg.desc}
            className="max-w-xl"
          >
            <form action={formAction} className="space-y-3.5">
              <input type="hidden" name="type" value={type} />

              <div>
                <Label htmlFor="title">
                  事项标题<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input
                  id="title"
                  name="title"
                  required
                  maxLength={60}
                  placeholder={titlePlaceholder(type)}
                />
              </div>

              <div>
                <Label htmlFor="desc">
                  详细说明<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Textarea
                  id="desc"
                  name="desc"
                  required
                  placeholder={descPlaceholder(type)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="zoneId">所属片区</Label>
                  <Select id="zoneId" name="zoneId" defaultValue={defaultZoneId ?? ""}>
                    <option value="">不确定 / 暂不指定</option>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.buildingName} · {z.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="location">具体位置</Label>
                  <Input
                    id="location"
                    name="location"
                    maxLength={60}
                    placeholder="如：3 号楼 2 层东侧卫生间"
                  />
                </div>
              </div>

              {cfg.fields.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {cfg.fields.map((f) => (
                    <div key={f.name} className={f.type === "textarea" ? "col-span-2" : ""}>
                      <Label htmlFor={`f_${f.name}`}>
                        {f.label}
                        {f.required && <span className="ml-0.5 text-red-500">*</span>}
                      </Label>
                      {f.type === "select" ? (
                        <Select
                          id={`f_${f.name}`}
                          name={`f_${f.name}`}
                          required={f.required}
                          defaultValue=""
                        >
                          <option value="" disabled>
                            请选择
                          </option>
                          {(f.options ?? []).map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </Select>
                      ) : f.type === "textarea" ? (
                        <Textarea
                          id={`f_${f.name}`}
                          name={`f_${f.name}`}
                          required={f.required}
                          placeholder={f.placeholder}
                          className="min-h-[64px]"
                        />
                      ) : (
                        <Input
                          id={`f_${f.name}`}
                          name={`f_${f.name}`}
                          required={f.required}
                          placeholder={f.placeholder}
                        />
                      )}
                      {f.hint && <p className="mt-1 text-[11px] text-slate-400">{f.hint}</p>}
                    </div>
                  ))}
                </div>
              )}

              <div>
                <Label htmlFor="priority">紧急程度</Label>
                <Select
                  id="priority"
                  name="priority"
                  defaultValue={cfg.defaultPriority}
                >
                  {(Object.keys(PRIORITY) as Priority[]).map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_LABEL[p]}
                      {p === cfg.defaultPriority ? "（默认）" : ""}
                    </option>
                  ))}
                </Select>
                <p className="mt-1 text-[11px] text-slate-400">
                  默认处理时限 {cfg.defaultSlaHours} 小时，超时将在列表中标记
                </p>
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
                  提交
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

function titlePlaceholder(type: TicketType) {
  switch (type) {
    case "REPAIR":
      return "如：3 号楼 402 卫生间水管漏水";
    case "COMPLAINT":
      return "如：夜间施工噪音影响休息";
    case "SAFETY":
      return "如：1 号楼西侧消防通道被电动车占用";
    case "INSPECT_ISSUE":
      return "如：垃圾清运不及时，桶站周边散落";
    default:
      return "一句话概括问题";
  }
}

function descPlaceholder(type: TicketType) {
  switch (type) {
    case "REPAIR":
      return "说明故障现象、影响范围、是否已断水断电，方便维修人员提前准备工具";
    case "COMPLAINT":
      return "写明发生时间、地点与经过，便于核实处理";
    case "SAFETY":
      return "说明隐患位置、涉及范围与可能后果";
    default:
      return "补充具体情况";
  }
}
