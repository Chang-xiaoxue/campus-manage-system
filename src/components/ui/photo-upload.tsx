"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 图片上传：先传到 /api/upload，再把地址以 JSON 塞进隐藏域随表单提交。
 * 服务端只收到字符串数组，不处理二进制。
 */
export function PhotoUpload({
  name = "photos",
  label = "现场照片",
  hint = "最多 6 张，单张不超过 5MB",
  max = 6,
}: {
  name?: string;
  label?: string;
  hint?: string;
  max?: number;
}) {
  const [urls, setUrls] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;

    const room = max - urls.length;
    if (room <= 0) {
      setErr(`最多上传 ${max} 张`);
      return;
    }

    setBusy(true);
    setErr(null);

    const fd = new FormData();
    for (const f of picked.slice(0, room)) fd.append("files", f);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = (await res.json()) as { urls?: string[]; error?: string };
      if (!res.ok || !json.urls) {
        setErr(json.error ?? "上传失败，请重试");
      } else {
        setUrls((prev) => [...prev, ...json.urls!]);
      }
    } catch {
      setErr("网络异常，上传失败");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[13px] font-medium text-slate-700">{label}</span>
        <span className="text-[11px] text-slate-400">
          {urls.length}/{max}
        </span>
      </div>

      <input type="hidden" name={name} value={JSON.stringify(urls)} />

      <div className="flex flex-wrap gap-2">
        {urls.map((u) => (
          <div
            key={u}
            className="group relative h-16 w-16 overflow-hidden rounded-lg ring-1 ring-slate-200"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => setUrls((prev) => prev.filter((x) => x !== u))}
              className="absolute right-0.5 top-0.5 rounded bg-slate-900/60 p-0.5 text-white opacity-0 transition group-hover:opacity-100"
              title="移除"
            >
              <X size={11} />
            </button>
          </div>
        ))}

        {urls.length < max && (
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "flex h-16 w-16 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 text-slate-400 transition hover:border-brand-400 hover:text-brand-600",
              busy && "opacity-60"
            )}
          >
            {busy ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ImagePlus size={16} />
            )}
            <span className="text-[10px]">{busy ? "上传中" : "添加"}</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        onChange={onPick}
        className="hidden"
      />

      {err ? (
        <p className="mt-1 text-[11px] text-red-600">{err}</p>
      ) : (
        <p className="mt-1 text-[11px] text-slate-400">{hint}</p>
      )}
    </div>
  );
}
