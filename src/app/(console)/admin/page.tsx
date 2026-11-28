import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  ClipboardList,
  FileText,
  Users,
  Workflow,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, Stat } from "@/components/ui/primitives";
import { ROLE_LABEL, type Role } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireRole("COMMUNITY", "LEADER");

  const [
    userCount,
    activeUserCount,
    deptCount,
    activeDeptCount,
    zoneCount,
    activeZoneCount,
    buildingCount,
    templateCount,
    itemCount,
    standardCount,
    ticketCount,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { active: true } }),
    prisma.dept.count(),
    prisma.dept.count({ where: { active: true } }),
    prisma.zone.count(),
    prisma.zone.count({ where: { active: true } }),
    prisma.building.count(),
    prisma.inspectTemplate.count({ where: { active: true } }),
    prisma.inspectItem.count(),
    prisma.standardItem.count({ where: { active: true } }),
    prisma.ticket.count(),
  ]);

  const entries = [
    {
      href: "/admin/users",
      icon: Users,
      title: "用户",
      main: `${activeUserCount}`,
      unit: "在岗 / 共 " + userCount + " 人",
      desc: "新增账号、调整角色与部门、重置密码、停用离岗人员",
    },
    {
      href: "/admin/depts",
      icon: Workflow,
      title: "部门",
      main: `${activeDeptCount}`,
      unit: "启用 / 共 " + deptCount + " 个",
      desc: "物业、社区处、后勤等承接单位，决定派单可选范围",
    },
    {
      href: "/admin/zones",
      icon: Building2,
      title: "楼宇与片区",
      main: `${activeZoneCount}`,
      unit: "启用片区 / 共 " + zoneCount + " 个",
      desc: `${buildingCount} 栋楼宇；片区是检查评价与四色图的底座`,
    },
    {
      href: "/admin/templates",
      icon: ClipboardList,
      title: "检查表",
      main: `${templateCount}`,
      unit: "套 / " + itemCount + " 个检查项",
      desc: "检查项与评分权重，改动只影响之后新建的检查",
    },
    {
      href: "/admin/standards",
      icon: FileText,
      title: "公示标准",
      main: `${standardCount}`,
      unit: "条有效",
      desc: "零星维修与大修基金的公示内容，师生端可查",
    },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <Stat label="在岗用户" value={activeUserCount} unit="人" hint={`共 ${userCount} 个账号`} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Stat label="启用片区" value={activeZoneCount} unit="个" hint={`共 ${zoneCount} 个，含停用`} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Stat label="在用工单" value={ticketCount} unit="件" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Stat label="检查项" value={itemCount} unit="项" hint={`${templateCount} 套模板`} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((e) => {
          const Icon = e.icon;
          return (
            <Link key={e.href} href={e.href} className="group">
              <Card className="h-full transition group-hover:ring-brand-300">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition group-hover:bg-brand-50 group-hover:text-brand-600">
                        <Icon size={14} />
                      </span>
                      <p className="text-[13px] font-medium text-slate-900">{e.title}</p>
                    </div>
                    <ArrowUpRight
                      size={14}
                      className="text-slate-300 transition group-hover:text-brand-500"
                    />
                  </div>
                  <p className="mt-2.5 text-xl font-semibold tnum text-slate-900">
                    {e.main}
                    <span className="ml-1 text-[11px] font-normal text-slate-400">{e.unit}</span>
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{e.desc}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>角色权限说明</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              角色同时决定「能进哪些页面」与「列表里能看到哪些数据」，二者由同一处配置驱动
            </p>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="divide-y divide-slate-100">
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <div key={r} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                <span className="shrink-0 text-xs font-medium text-slate-800">{ROLE_LABEL[r]}</span>
                <span className="text-right text-[11px] leading-relaxed text-slate-500">
                  {permissionText(r)}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function permissionText(role: Role) {
  switch (role) {
    case "STAFF":
      return "报修、投诉建议、评价处理结果；仅能看到自己提交的工单";
    case "PROPERTY":
      return "接单、处置、回复、上传整改结果；可见本部门单与待受理池";
    case "COMMUNITY":
      return "派单、转办、检查打分、督办、全部配置项";
    case "LEADER":
      return "全局数据与大屏、代为确认、全部配置项";
  }
}
