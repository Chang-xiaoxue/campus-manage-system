import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function StandardPage() {
  await requireUser();

  const items = await prisma.standardItem.findMany({
    where: { active: true },
    orderBy: [{ module: "asc" }, { title: "asc" }],
  });

  const groups: Record<string, typeof items> = {};
  for (const i of items) {
    (groups[i.module] ??= []).push(i);
  }

  const FLOW = ["报修", "现场勘查", "方案公示", "上报审批", "施工", "竣工验收", "结算"];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">维修标准公示</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          公开物业可承担的服务项目、服务标准与维修时效，师生可据此判断应由谁承接
        </p>
      </div>

      {Object.entries(groups).map(([module, list]) => (
        <Card key={module}>
          <CardHeader>
            <div>
              <CardTitle>{module}</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">{list.length} 项公示内容</p>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="divide-y divide-slate-100">
              {list.map((i) => (
                <div key={i.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[13px] font-medium text-slate-800">{i.title}</p>
                    {i.effectiveAt && (
                      <span className="shrink-0 text-[11px] text-slate-400">
                        自 {fmtDate(i.effectiveAt)} 起
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{i.content}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      {groups["大修基金"] && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>大修基金使用流程</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                涉及公共部位与共用设施设备的大修、更新、改造
              </p>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-1.5">
              {FLOW.map((step, idx) => (
                <div key={step} className="flex items-center gap-1.5">
                  <span className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-700 ring-1 ring-slate-200">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[9px] font-medium text-white">
                      {idx + 1}
                    </span>
                    {step}
                  </span>
                  {idx < FLOW.length - 1 && <span className="text-slate-300">→</span>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
