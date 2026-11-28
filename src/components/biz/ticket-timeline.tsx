import { fmtDateTime } from "@/lib/utils";
import { cn } from "@/lib/utils";

const ACTION_TEXT: Record<string, string> = {
  CREATE: "提交工单",
  ASSIGN: "派单",
  START: "开始处置",
  REPLY: "回复处理结果",
  TRANSFER: "转办",
  RETURN: "退回",
  CONFIRM: "确认完成",
  ARCHIVE: "归档",
  COMMENT: "补充说明",
};

const ACTION_TONE: Record<string, string> = {
  CREATE: "bg-blue-500",
  ASSIGN: "bg-blue-500",
  START: "bg-indigo-500",
  REPLY: "bg-emerald-500",
  CONFIRM: "bg-emerald-600",
  TRANSFER: "bg-slate-400",
  RETURN: "bg-red-500",
  ARCHIVE: "bg-slate-400",
  COMMENT: "bg-slate-300",
};

export interface TimelineLog {
  id: string;
  action: string;
  toStatus: string;
  note: string | null;
  photos: string | null;
  stage: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
}

const STAGE_LABEL: Record<string, { text: string; cls: string }> = {
  BEFORE: { text: "整改前", cls: "bg-red-50 text-red-600 ring-red-200" },
  AFTER: { text: "整改后", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
};

function parsePhotos(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** 整改前后对比：取最早一张"整改前"与最新一张"整改后" */
function PhotoCompare({ logs }: { logs: TimelineLog[] }) {
  const before = logs.find((l) => l.stage === "BEFORE" && parsePhotos(l.photos).length > 0);
  const after = [...logs].reverse().find((l) => l.stage === "AFTER" && parsePhotos(l.photos).length > 0);
  if (!before || !after) return null;

  const b = parsePhotos(before.photos)[0];
  const a = parsePhotos(after.photos)[0];

  return (
    <div className="mx-5 mt-4 overflow-hidden rounded-lg ring-1 ring-slate-200">
      <div className="flex items-center justify-between bg-slate-50/80 px-3 py-1.5">
        <p className="text-[11px] font-medium text-slate-600">整改前后对比</p>
        <p className="text-[10px] text-slate-400">验收依据</p>
      </div>
      <div className="grid grid-cols-2 gap-px bg-slate-200">
        {[
          { url: b, label: "整改前", cls: "text-red-600" },
          { url: a, label: "整改后", cls: "text-emerald-600" },
        ].map((x) => (
          <div key={x.label} className="relative bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.url} alt={x.label} className="h-32 w-full object-cover" />
            <span
              className={cn(
                "absolute left-1.5 top-1.5 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium",
                x.cls
              )}
            >
              {x.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TicketTimeline({ logs }: { logs: TimelineLog[] }) {
  if (logs.length === 0) {
    return <p className="px-5 py-8 text-center text-xs text-slate-400">暂无流转记录</p>;
  }

  return (
    <div>
      <PhotoCompare logs={logs} />
      <ol className="relative space-y-0 px-5 py-4">
        {logs.map((log, idx) => {
        const last = idx === logs.length - 1;
        return (
          <li key={log.id} className="relative flex gap-3 pb-5 last:pb-0">
            {/* 竖线 */}
            {!last && (
              <span className="absolute left-[5px] top-4 h-full w-px bg-slate-200" aria-hidden />
            )}
            {/* 圆点 */}
            <span
              className={cn(
                "relative z-10 mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-white",
                ACTION_TONE[log.action] ?? "bg-slate-300"
              )}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <p className="text-[13px] font-medium text-slate-900">
                    {ACTION_TEXT[log.action] ?? log.action}
                  </p>
                  {STAGE_LABEL[log.stage] && (
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset",
                        STAGE_LABEL[log.stage].cls
                      )}
                    >
                      {STAGE_LABEL[log.stage].text}
                    </span>
                  )}
                </div>
                <time className="text-[11px] text-slate-400 tnum">{fmtDateTime(log.createdAt)}</time>
              </div>
              {log.note && (
                <p className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-600">
                  {log.note}
                </p>
              )}
              {(() => {
                const urls = parsePhotos(log.photos);
                if (urls.length === 0) return null;
                return (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {urls.map((u) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={u}
                        src={u}
                        alt="现场照片"
                        className="h-14 w-14 rounded object-cover ring-1 ring-slate-200"
                      />
                    ))}
                  </div>
                );
              })()}
              <p className="mt-1 text-[11px] text-slate-400">
                操作人：{log.actorName}
              </p>
            </div>
          </li>
        );
        })}
      </ol>
    </div>
  );
}
