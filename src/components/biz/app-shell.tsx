"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  ClipboardCheck,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  MonitorPlay,
  NotebookPen,
  Settings,
  ShieldAlert,
  Wrench,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLE_LABEL, ROLE_SHORT, type Role } from "@/lib/constants";
import { logout } from "@/app/login/actions";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles: Role[];
}

const NAV: Array<{ group: string; items: NavItem[] }> = [
  {
    group: "概览",
    items: [
      {
        href: "/dashboard",
        label: "工作台",
        icon: LayoutDashboard,
        roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
      },
      {
        href: "/zone-map",
        label: "四色分片图",
        icon: Map,
        roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
      },
    ],
  },
  {
    group: "业务办理",
    items: [
      {
        href: "/inspection",
        label: "检查评价",
        icon: ClipboardCheck,
        roles: ["COMMUNITY", "PROPERTY", "LEADER"],
      },
      {
        href: "/ticket",
        label: "工单中心",
        icon: Inbox,
        roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
      },
      {
        href: "/repair",
        label: "维修报修",
        icon: Wrench,
        roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
      },
      {
        href: "/complaint",
        label: "投诉建议",
        icon: MessageSquare,
        roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
      },
      {
        href: "/safety",
        label: "安全工作",
        icon: ShieldAlert,
        roles: ["PROPERTY", "COMMUNITY", "LEADER"],
      },
    ],
  },
  {
    group: "基础管理",
    items: [
      {
        href: "/worklog",
        label: "日常工作",
        icon: NotebookPen,
        roles: ["PROPERTY", "COMMUNITY"],
      },
      {
        href: "/standard",
        label: "维修标准",
        icon: FileText,
        roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
      },
      {
        href: "/admin",
        label: "用户与配置",
        icon: Settings,
        roles: ["COMMUNITY", "LEADER"],
      },
    ],
  },
];

const ROLE_BADGE: Record<Role, string> = {
  STAFF: "bg-slate-100 text-slate-600",
  PROPERTY: "bg-blue-50 text-blue-700",
  COMMUNITY: "bg-indigo-50 text-indigo-700",
  LEADER: "bg-amber-50 text-amber-700",
};

export function AppShell({
  user,
  children,
}: {
  user: { name: string; role: Role; title: string | null; dept: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const current = NAV.flatMap((g) => g.items).find(
    (i) => pathname === i.href || pathname.startsWith(i.href + "/")
  );

  const visibleNav = NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.roles.includes(user.role)),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* 移动端遮罩 */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* 侧边栏 */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center gap-2.5 border-b border-slate-100 px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-slate-900">校园数智化管理</p>
            <p className="truncate text-[10px] text-slate-400">后勤 · 社区 · 物业</p>
          </div>
          <button
            className="ml-auto rounded p-1 text-slate-400 lg:hidden"
            onClick={() => setOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {visibleNav.map((group) => (
            <div key={group.group}>
              <p className="mb-1.5 px-2 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                {group.group}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(item.href + "/");
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition",
                        active
                          ? "bg-brand-50 font-medium text-brand-700"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      )}
                    >
                      <Icon size={16} className={active ? "text-brand-600" : "text-slate-400"} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <Link
            href="/screen"
            target="_blank"
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-600 transition hover:bg-slate-50"
          >
            <MonitorPlay size={16} className="text-slate-400" />
            数据大屏
            <span className="ml-auto text-[10px] text-slate-300">新窗口</span>
          </Link>
        </div>
      </aside>

      {/* 主区 */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-6">
          <button
            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu size={18} />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-slate-900">
              {current?.label ?? "工作台"}
            </h1>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/screen"
              target="_blank"
              className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 sm:flex"
            >
              <BarChart3 size={13} />
              大屏
            </Link>

            <div className="flex items-center gap-2 rounded-lg px-1 py-1">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-[11px] font-medium text-white">
                {user.name.slice(0, 1)}
              </div>
              <div className="hidden leading-tight sm:block">
                <p className="text-xs font-medium text-slate-900">{user.name}</p>
                <p className="text-[10px] text-slate-400">{user.dept ?? ROLE_LABEL[user.role]}</p>
              </div>
              <span className={cn("ml-1 rounded px-1.5 py-0.5 text-[10px]", ROLE_BADGE[user.role])}>
                {ROLE_SHORT[user.role]}
              </span>
            </div>

            <form action={logout}>
              <button
                type="submit"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                title="退出登录"
              >
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
