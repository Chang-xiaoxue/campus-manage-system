"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** 大屏时钟 + 每分钟自动刷新数据 */
export function ScreenClock() {
  const [now, setNow] = useState<Date | null>(null);
  const router = useRouter();

  useEffect(() => {
    setNow(new Date());
    const tick = setInterval(() => setNow(new Date()), 1000);
    const refresh = setInterval(() => router.refresh(), 60_000);
    return () => {
      clearInterval(tick);
      clearInterval(refresh);
    };
  }, [router]);

  if (!now) return <span className="text-[11px] text-white/30">—</span>;

  const p = (n: number) => String(n).padStart(2, "0");
  const week = ["日", "一", "二", "三", "四", "五", "六"][now.getDay()];

  return (
    <div className="text-right">
      <p className="text-lg font-medium tnum text-white/90">
        {p(now.getHours())}:{p(now.getMinutes())}
        <span className="ml-1 text-xs text-white/40">
          {p(now.getSeconds())}
        </span>
      </p>
      <p className="text-[10px] text-white/35 tnum">
        {now.getFullYear()}-{p(now.getMonth() + 1)}-{p(now.getDate())} 周{week}
      </p>
    </div>
  );
}
