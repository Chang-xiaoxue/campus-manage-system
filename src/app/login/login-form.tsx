"use client";

import { useState } from "react";
import { Building2, Crown, UserRound, Wrench, ArrowRight, Loader2 } from "lucide-react";
import { Button, Input, Label } from "@/components/ui/primitives";
import { loginAsRole, loginWithPassword } from "./actions";
import { ROLE_LABEL, type Role } from "@/lib/constants";
import { cn } from "@/lib/utils";

const ROLE_META: Record<
  Role,
  { icon: React.ElementType; tone: string; desc: string }
> = {
  STAFF: {
    icon: UserRound,
    tone: "text-slate-600 bg-slate-100",
    desc: "报修 · 投诉建议 · 评价处理结果",
  },
  PROPERTY: {
    icon: Wrench,
    tone: "text-blue-600 bg-blue-50",
    desc: "接单处置 · 回复结果 · 上传整改照片",
  },
  COMMUNITY: {
    icon: Building2,
    tone: "text-indigo-600 bg-indigo-50",
    desc: "派单转办 · 检查打分 · 监督整改",
  },
  LEADER: {
    icon: Crown,
    tone: "text-amber-600 bg-amber-50",
    desc: "查看大屏 · 掌握全局趋势",
  },
};

const ORDER: Role[] = ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"];

export function LoginForm({
  demoAccounts,
  error,
}: {
  demoAccounts: Array<{ role: string; name: string; title: string | null }>;
  error?: string;
}) {
  const [tab, setTab] = useState<"demo" | "password">("demo");
  const [pending, setPending] = useState(false);

  const findDemo = (role: Role) => demoAccounts.find((a) => a.role === role);

  return (
    <div className="w-full">
      <div className="lg:hidden mb-8">
        <p className="text-lg font-semibold text-slate-900">校园数智化管理平台</p>
        <p className="mt-1 text-xs text-slate-500">物业检查评价 · 问题整改闭环 · 报修投诉跟踪</p>
      </div>

      <h2 className="text-xl font-semibold text-slate-900">登录</h2>
      <p className="mt-1 text-sm text-slate-500">请选择你的身份进入平台</p>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-700 ring-1 ring-red-100">
          {error}
        </div>
      )}

      <div className="mt-6 inline-flex rounded-lg bg-slate-100 p-0.5">
        {(
          [
            ["demo", "演示账号"],
            ["password", "账号密码"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition",
              tab === k ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "demo" ? (
        <div className="mt-4 space-y-2.5">
          {ORDER.map((role) => {
            const meta = ROLE_META[role];
            const Icon = meta.icon;
            const demo = findDemo(role);
            return (
              <form
                key={role}
                action={loginAsRole}
                onSubmit={() => setPending(true)}
              >
                <input type="hidden" name="role" value={role} />
                <button
                  type="submit"
                  className="group flex w-full items-center gap-3 rounded-xl bg-white p-3.5 text-left ring-1 ring-slate-200 transition hover:ring-brand-300 hover:shadow-card"
                >
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", meta.tone)}>
                    <Icon size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">{ROLE_LABEL[role]}</span>
                      {demo && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                          {demo.name}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-slate-400">{meta.desc}</span>
                  </span>
                  <ArrowRight
                    size={15}
                    className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500"
                  />
                </button>
              </form>
            );
          })}

          {pending && (
            <p className="flex items-center justify-center gap-1.5 pt-1 text-xs text-slate-400">
              <Loader2 size={12} className="animate-spin" /> 正在进入…
            </p>
          )}

          <p className="pt-2 text-[11px] leading-relaxed text-slate-400">
            演示模式无需密码。生产环境应关闭此入口，仅保留账号密码登录与企业微信/统一身份认证。
          </p>
        </div>
      ) : (
        <form action={loginWithPassword} className="mt-4 space-y-3.5">
          <div>
            <Label htmlFor="phone">手机号</Label>
            <Input id="phone" name="phone" placeholder="请输入手机号" autoComplete="username" />
          </div>
          <div>
            <Label htmlFor="password">密码</Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="请输入密码"
              autoComplete="current-password"
            />
          </div>
          <Button type="submit" variant="primary" className="w-full">
            登录
          </Button>
          <p className="text-[11px] text-slate-400">
            演示账号密码统一为 <span className="font-medium text-slate-600">123456</span>，手机号见 README。
          </p>
        </form>
      )}
    </div>
  );
}
