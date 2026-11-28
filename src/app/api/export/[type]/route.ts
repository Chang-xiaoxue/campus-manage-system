import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { parseListQuery } from "@/lib/query";
import { toCsv } from "@/lib/csv";
import { EXPORTS, isExportType } from "@/lib/export";

/**
 * CSV 导出
 * 查询串与列表页完全一致（q / status / type / zoneId / from / to / level / mine），
 * 权限复用列表的可见性规则——导不出页面上看不见的数据。
 */
export async function GET(
  req: Request,
  ctx: { params: Promise<{ type: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { type } = await ctx.params;
  if (!isExportType(type)) {
    return NextResponse.json({ error: "不支持的导出类型" }, { status: 404 });
  }

  const def = EXPORTS[type];
  const url = new URL(req.url);
  const sp = Object.fromEntries(url.searchParams.entries());
  const q = parseListQuery(sp);

  const rows = await def.load(
    { id: user.id, role: user.role, deptId: user.deptId },
    q
  );

  const csv = toCsv(def.headers, rows);

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const filename = `${def.name}_${stamp}_${rows.length}条.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      // filename 给老浏览器兜底，filename* 让中文名正确显示
      "Content-Disposition": `attachment; filename="${type}.csv"; filename*=UTF-8''${encodeURIComponent(
        filename
      )}`,
      "Cache-Control": "no-store",
    },
  });
}
