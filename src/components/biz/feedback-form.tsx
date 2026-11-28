"use client";

import { useActionState, useState } from "react";
import { Loader2, Star } from "lucide-react";
import { Button, Label, Textarea } from "@/components/ui/primitives";
import { confirmWithFeedbackAction, type ActionResult } from "@/app/(console)/ticket/actions";
import { cn } from "@/lib/utils";

/** 闭环最后一环：评价并确认完成 */
export function FeedbackForm({ ticketId }: { ticketId: string }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    confirmWithFeedbackAction,
    null
  );

  if (state?.ok) {
    return (
      <div className="rounded-lg bg-emerald-50 px-3 py-3 text-xs text-emerald-700 ring-1 ring-emerald-100">
        已确认完成并提交评价，工单已闭环。
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="ticketId" value={ticketId} />
      <input type="hidden" name="rating" value={rating} />

      <div>
        <Label>处理结果满意度</Label>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(n)}
              className="p-0.5"
              aria-label={`${n} 星`}
            >
              <Star
                size={22}
                className={cn(
                  "transition",
                  (hover || rating) >= n
                    ? "fill-amber-400 text-amber-400"
                    : "fill-transparent text-slate-300"
                )}
              />
            </button>
          ))}
          {rating > 0 && (
            <span className="ml-1 text-xs text-slate-500">
              {["很差", "较差", "一般", "满意", "非常满意"][rating - 1]}
            </span>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="comment">评价说明</Label>
        <Textarea
          id="comment"
          name="comment"
          placeholder="可以说明处理是否及时、是否解决实际问题（选填）"
        />
      </div>

      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
          {state.error}
        </p>
      )}

      <Button type="submit" variant="success" className="w-full justify-center" disabled={pending}>
        {pending && <Loader2 size={13} className="animate-spin" />}
        确认完成并提交评价
      </Button>
      <p className="text-[11px] leading-relaxed text-slate-400">
        确认后工单状态变为「已完成」，对应片区若不再有未闭环问题，四色图中的告警标记将自动消除。
      </p>
    </form>
  );
}
