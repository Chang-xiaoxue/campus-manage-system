"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ClipboardList,
  FileText,
  LayoutGrid,
  Users,
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "概览", icon: LayoutGrid },
  { href: "/admin/users", label: "用户", icon: Users },
  { href: "/admin/depts", label: "部门", icon: Workflow },
  { href: "/admin/zones", label: "楼宇与片区", icon: Building2 },
  { href: "/admin/templates", label: "检查表", icon: ClipboardList },
  { href: "/admin/standards", label: "公示标准", icon: FileText },
];

export function AdminTabs() {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200/70 shadow-card">
      {TABS.map((t) => {
        // /admin 是父级，必须精确匹配，否则任何子页都会把它点亮
        const active =
          t.href === "/admin"
            ? pathname === "/admin"
            : pathname === t.href || pathname.startsWith(t.href + "/");
        const Icon = t.icon;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition",
              active
                ? "bg-slate-900 font-medium text-white"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <Icon size={13} className={active ? "text-white/80" : "text-slate-400"} />
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
