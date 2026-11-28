import { requireRole } from "@/lib/auth";
import { AdminTabs } from "./admin-tabs";

export const dynamic = "force-dynamic";

/**
 * 后台统一守卫：一次 requireRole，所有子页面继承。
 * 子页面仍各自调用一次（getCurrentUser 有 React cache，不会重复查库），
 * 属于纵深防御——万一以后加平行路由绕开 layout，也不会裸奔。
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("COMMUNITY", "LEADER");

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">用户与配置</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          组织、空间、检查表与公示口径都在这里维护；停用的对象不再出现在下拉里，历史记录照常保留
        </p>
      </div>

      <AdminTabs />

      {children}
    </div>
  );
}
