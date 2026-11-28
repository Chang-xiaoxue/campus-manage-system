import Link from "next/link";
import {
  Badge,
  Empty,
  Table,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import {
  PRIORITY_LABEL,
  STATUS_LABEL,
  STATUS_STYLE,
  type Priority,
  type TicketStatus,
} from "@/lib/constants";
import { fmtDateTime, isOverdue } from "@/lib/utils";

export interface MiniTicket {
  id: string;
  code: string;
  title: string;
  status: string;
  priority: string;
  location: string | null;
  createdAt: Date;
  dueAt: Date | null;
  zoneName: string | null;
  assigneeName: string | null;
}

export function TicketTable({ tickets, emptyText }: { tickets: MiniTicket[]; emptyText?: string }) {
  if (tickets.length === 0) {
    return <Empty title="暂无记录" desc={emptyText ?? "当前筛选条件下没有工单"} />;
  }

  return (
    <TableWrap>
      <Table>
        <thead>
          <tr>
            <Th>事项</Th>
            <Th>位置</Th>
            <Th>状态</Th>
            <Th>优先级</Th>
            <Th>责任人</Th>
            <Th>时限</Th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => {
            const late = t.status !== "DONE" && t.status !== "ARCHIVED" && isOverdue(t.dueAt);
            return (
              <tr key={t.id} className="transition hover:bg-slate-50/70">
                <Td>
                  <Link href={`/ticket/${t.id}`} className="block max-w-[320px]">
                    <span className="block truncate text-[13px] font-medium text-slate-900 hover:text-brand-700">
                      {t.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-400">
                      {t.code} · {fmtDateTime(t.createdAt)}
                    </span>
                  </Link>
                </Td>
                <Td className="whitespace-nowrap text-xs text-slate-500">
                  {t.zoneName ?? t.location ?? "—"}
                </Td>
                <Td>
                  <Badge className={STATUS_STYLE[t.status as TicketStatus]}>
                    {STATUS_LABEL[t.status as TicketStatus]}
                  </Badge>
                </Td>
                <Td className="whitespace-nowrap text-[11px] text-slate-500">
                  {PRIORITY_LABEL[t.priority as Priority]}
                </Td>
                <Td className="whitespace-nowrap text-xs text-slate-500">
                  {t.assigneeName ?? "待派单"}
                </Td>
                <Td className="whitespace-nowrap">
                  <span className={late ? "text-xs text-red-600" : "text-xs text-slate-500"}>
                    {late && "超时 "}
                    {fmtDateTime(t.dueAt)}
                  </span>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </TableWrap>
  );
}
