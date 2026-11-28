import { prisma } from "@/lib/db";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;

  let demoAccounts: Array<{ role: string; name: string; title: string | null }> = [];
  try {
    const users = await prisma.user.findMany({
      where: { active: true },
      orderBy: [{ createdAt: "asc" }],
    });
    const seen = new Set<string>();
    for (const u of users) {
      if (!seen.has(u.role)) {
        seen.add(u.role);
        demoAccounts.push({ role: u.role, name: u.name, title: u.title });
      }
    }
  } catch {
    // 数据库尚未初始化时，仍展示登录界面
  }

  return (
    <div className="flex min-h-screen">
      {/* 左侧品牌区 */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:flex">
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #3b82f6 0, transparent 45%), radial-gradient(circle at 80% 70%, #16a34a 0, transparent 40%)",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold tracking-wide">校园数智化管理平台</p>
              <p className="text-[11px] text-white/50">Campus Facility Management</p>
            </div>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-3xl font-semibold leading-snug">
            让每一个片区的问题
            <br />
            都能被看见、被处置、被确认
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/60">
            检查打分自动生成四色分片图，扣分项一键转为整改工单，
            处置结果回传发起人确认——一条闭环，全程留痕。
          </p>

          <div className="mt-10 grid grid-cols-4 gap-2">
            {[
              { c: "#16a34a", t: "优秀" },
              { c: "#2563eb", t: "良好" },
              { c: "#f59e0b", t: "一般" },
              { c: "#dc2626", t: "差" },
            ].map((x) => (
              <div key={x.t} className="rounded-lg bg-white/5 p-3 ring-1 ring-white/10">
                <div className="mb-2 h-8 rounded" style={{ background: x.c, opacity: 0.85 }} />
                <p className="text-[11px] text-white/60">{x.t}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-[11px] text-white/30">
          演示原型 · 数据为演示数据 · 架构对标生产环境
        </p>
      </div>

      {/* 右侧登录区 */}
      <div className="flex w-full flex-col justify-center px-6 py-10 lg:w-[520px] lg:px-12">
        <LoginForm demoAccounts={demoAccounts} error={sp?.error} />
      </div>
    </div>
  );
}
