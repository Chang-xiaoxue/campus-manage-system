import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { assertTicketVisible } from "@/lib/access";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Separator,
} from "@/components/ui/primitives";
import { TicketTimeline } from "@/components/biz/ticket-timeline";
import { TicketActionPanel } from "@/components/biz/ticket-actions";
import { FeedbackForm } from "@/components/biz/feedback-form";
import {
  PRIORITY_LABEL,
  PRIORITY_STYLE,
  STATUS_LABEL,
  STATUS_STYLE,
  TICKET_TYPE_LABEL,
  type Priority,
  type Role,
  type TicketStatus,
  type TicketType,
} from "@/lib/constants";
import { fmtDateTime, isOverdue } from "@/lib/utils";
import { TYPE_CONFIG } from "@/lib/workflow/types";

export const dynamic = "force-dynamic";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const [ticket, assignees, depts] = await Promise.all([
    prisma.ticket.findUnique({
      where: { id },
      include: {
        zone: true,
        creator: true,
        assignee: true,
        dept: true,
        inspect: true,
        feedback: true,
        logs: { include: { actor: true }, orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.user.findMany({
      where: { role: "PROPERTY", active: true },
      select: { id: true, name: true, title: true },
    }),
    prisma.dept.findMany({ select: { id: true, name: true } }),
  ]);

  if (!ticket) notFound();

  // 数据级权限：不可见即 404，不泄露"这单是否存在"
  await assertTicketVisible(ticket.id, user);

  const late = ticket.status !== "DONE" && ticket.status !== "ARCHIVED" && isOverdue(ticket.dueAt);
  const canFeedback =
    ticket.status === "CONFIRMING" &&
    (ticket.creatorId === user.id || user.role === "COMMUNITY" || user.role === "LEADER");

  return (
    <div className="space-y-4">
      <Link
        href="/ticket"
        className="inline-flex items-center gap-1 text-xs text-slate-500 transition hover:text-slate-800"
      >
        <ArrowLeft size={13} />
        返回工单列表
      </Link>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* 主区 */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={STATUS_STYLE[ticket.status as TicketStatus]}>
                  {STATUS_LABEL[ticket.status as TicketStatus]}
                </Badge>
                <Badge className={PRIORITY_STYLE[ticket.priority as Priority]}>
                  {PRIORITY_LABEL[ticket.priority as Priority]}优先级
                </Badge>
                <Badge className="bg-slate-50 text-slate-600 ring-slate-200">
                  {TICKET_TYPE_LABEL[ticket.type as TicketType]}
                </Badge>
                {late && (
                  <Badge className="bg-red-50 text-red-700 ring-red-200">已超时</Badge>
                )}
              </div>

              <h2 className="mt-3 text-lg font-semibold leading-snug text-slate-900">
                {ticket.title}
              </h2>
              <p className="mt-1 text-[11px] text-slate-400 tnum">
                {ticket.code} · 创建于 {fmtDateTime(ticket.createdAt)}
              </p>

              <Separator className="my-4" />

              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {ticket.desc}
              </p>

              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} />
                  {ticket.zone?.name ?? ticket.location ?? "未标注位置"}
                </span>
                <span>发起人：{ticket.creator.name}</span>
                <span>责任人：{ticket.assignee?.name ?? "待派单"}</span>
                <span>承接部门：{ticket.dept?.name ?? "待分配"}</span>
                <span className={late ? "text-red-600" : ""}>
                  时限：{ticket.dueAt ? fmtDateTime(ticket.dueAt) : "—"}
                </span>
              </div>

              {ticket.inspectId && (
                <div className="mt-4 rounded-lg bg-amber-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800 ring-1 ring-amber-100">
                  该工单由检查评价扣分自动生成。
                  <Link href="/inspection" className="ml-1 underline hover:text-amber-900">
                    查看检查记录
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 时间轴 */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>流转记录</CardTitle>
                <p className="mt-0.5 text-xs text-slate-500">
                  全过程留痕，共 {ticket.logs.length} 条
                </p>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <TicketTimeline
                logs={ticket.logs.map((l) => ({
                  id: l.id,
                  action: l.action,
                  toStatus: l.toStatus,
                  note: l.note,
                  photos: l.photos,
                  stage: l.stage,
                  actorName: l.actor.name,
                  actorRole: l.actor.role,
                  createdAt: l.createdAt.toISOString(),
                }))}
              />
            </CardContent>
          </Card>
        </div>

        {/* 侧栏 */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>处理操作</CardTitle>
            </CardHeader>
            <CardContent>
              <TicketActionPanel
                ticket={{
                  id: ticket.id,
                  status: ticket.status,
                  creatorId: ticket.creatorId,
                  type: ticket.type,
                  assigneeId: ticket.assigneeId,
                }}
                actor={{ id: user.id, role: user.role as Role }}
                assignees={assignees}
                depts={depts}
              />
            </CardContent>
          </Card>

          {canFeedback && (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>评价与确认</CardTitle>
                  <p className="mt-0.5 text-xs text-slate-500">确认后工单闭环</p>
                </div>
              </CardHeader>
              <CardContent>
                <FeedbackForm ticketId={ticket.id} />
              </CardContent>
            </Card>
          )}

          {ticket.feedback && (
            <Card>
              <CardHeader>
                <CardTitle>发起人评价</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={16}
                      className={
                        n <= ticket.feedback!.rating
                          ? "fill-amber-400 text-amber-400"
                          : "fill-transparent text-slate-300"
                      }
                    />
                  ))}
                  <span className="ml-1.5 text-xs text-slate-500">
                    {ticket.feedback.rating} 分
                  </span>
                </div>
                {ticket.feedback.comment && (
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {ticket.feedback.comment}
                  </p>
                )}
                <p className="mt-2 text-[11px] text-slate-400">
                  {fmtDateTime(ticket.feedback.createdAt)}
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>工单信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <Row label="工单编号" value={ticket.code} />
              <Row label="业务类型" value={TICKET_TYPE_LABEL[ticket.type as TicketType]} />
              {metaRows(ticket.type, ticket.meta).map((r) => (
                <Row key={r.label} label={r.label} value={r.value} />
              ))}
              <Row label="来源" value={ticket.sourceType === "INSPECTION" ? "检查评价生成" : "主动上报"} />
              <Row label="所属片区" value={ticket.zone?.name ?? "—"} />
              <Row label="创建时间" value={fmtDateTime(ticket.createdAt)} />
              <Row
                label="关闭时间"
                value={ticket.closedAt ? fmtDateTime(ticket.closedAt) : "—"}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-slate-400">{label}</span>
      <span className="text-right text-slate-700">{value}</span>
    </div>
  );
}

/** 业务专属字段：按 TYPE_CONFIG 的 label 还原展示 */
function metaRows(type: string, meta: string | null) {
  if (!meta) return [];
  let obj: Record<string, unknown>;
  try {
    obj = JSON.parse(meta) as Record<string, unknown>;
  } catch {
    return [];
  }
  const cfg = TYPE_CONFIG[type as TicketType];
  if (!cfg) return [];
  return cfg.fields
    .filter((f) => typeof obj[f.name] === "string" && obj[f.name])
    .map((f) => ({ label: f.label, value: String(obj[f.name]) }));
}
