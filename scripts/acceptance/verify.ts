import { canTransit } from "../../src/lib/workflow/guard";

type Case = {
  name: string;
  ticket: {
    id: string;
    status: string;
    creatorId: string;
    type: string;
    /** 不给 = 跳过归属校验（模拟只关心状态/角色的调用方） */
    assigneeId?: string | null;
  };
  action: string;
  actor: { id: string; role: string };
  expect: boolean;
};

const cases: Case[] = [
  {
    name: "待受理状态直接确认完成（应拦截）",
    ticket: { id: "t1", status: "PENDING", creatorId: "u1", type: "REPAIR" },
    action: "CONFIRM",
    actor: { id: "u1", role: "STAFF" },
    expect: false,
  },
  {
    name: "已派单状态直接归档（应拦截）",
    ticket: { id: "t1", status: "ASSIGNED", creatorId: "u1", type: "REPAIR" },
    action: "ARCHIVE",
    actor: { id: "u3", role: "COMMUNITY" },
    expect: false,
  },
  {
    name: "待受理 → 派单（物业，应通过）",
    ticket: { id: "t1", status: "PENDING", creatorId: "u1", type: "REPAIR" },
    action: "ASSIGN",
    actor: { id: "u2", role: "PROPERTY" },
    expect: true,
  },
  {
    name: "待受理 → 派单（师生，无权限应拦截）",
    ticket: { id: "t1", status: "PENDING", creatorId: "u1", type: "REPAIR" },
    action: "ASSIGN",
    actor: { id: "u1", role: "STAFF" },
    expect: false,
  },
  {
    name: "待确认 → 确认完成（发起人，应通过）",
    ticket: { id: "t1", status: "CONFIRMING", creatorId: "u1", type: "REPAIR" },
    action: "CONFIRM",
    actor: { id: "u1", role: "STAFF" },
    expect: true,
  },
  {
    name: "待确认 → 确认完成（非发起人的师生，应拦截）",
    ticket: { id: "t1", status: "CONFIRMING", creatorId: "u1", type: "REPAIR" },
    action: "CONFIRM",
    actor: { id: "u9", role: "STAFF" },
    expect: false,
  },
  {
    name: "处置中 → 回复结果（物业，应通过）",
    ticket: { id: "t1", status: "PROCESSING", creatorId: "u1", type: "REPAIR" },
    action: "REPLY",
    actor: { id: "u2", role: "PROPERTY" },
    expect: true,
  },
  {
    name: "已完成状态再次回复（应拦截）",
    ticket: { id: "t1", status: "DONE", creatorId: "u1", type: "REPAIR" },
    action: "REPLY",
    actor: { id: "u2", role: "PROPERTY" },
    expect: false,
  },

  /* ── 归属级校验（assigneeId 已知时生效） ── */
  {
    name: "非责任人回复他人工单（应拦截）",
    ticket: {
      id: "t1",
      status: "PROCESSING",
      creatorId: "u1",
      type: "REPAIR",
      assigneeId: "u2",
    },
    action: "REPLY",
    actor: { id: "u3", role: "PROPERTY" },
    expect: false,
  },
  {
    name: "责任人本人回复工单（应通过）",
    ticket: {
      id: "t1",
      status: "PROCESSING",
      creatorId: "u1",
      type: "REPAIR",
      assigneeId: "u2",
    },
    action: "REPLY",
    actor: { id: "u2", role: "PROPERTY" },
    expect: true,
  },
  {
    name: "非责任人开始处置他人工单（应拦截）",
    ticket: {
      id: "t1",
      status: "ASSIGNED",
      creatorId: "u1",
      type: "REPAIR",
      assigneeId: "u2",
    },
    action: "START",
    actor: { id: "u3", role: "PROPERTY" },
    expect: false,
  },
  {
    name: "社区处转办他人工单（督办，应通过）",
    ticket: {
      id: "t1",
      status: "PROCESSING",
      creatorId: "u1",
      type: "REPAIR",
      assigneeId: "u2",
    },
    action: "TRANSFER",
    actor: { id: "u3", role: "COMMUNITY" },
    expect: true,
  },
];

let pass = 0;
let fail = 0;

for (const c of cases) {
  const r = canTransit(c.ticket as never, c.action as never, c.actor as never);
  const ok = r.ok === c.expect;
  if (ok) pass++;
  else fail++;
  console.log(
    `${ok ? "✓" : "✗"} ${c.name}  → 实际 ${r.ok ? "允许" : "拦截"}${
      r.reason ? `（${r.reason}）` : ""
    }`
  );
}

console.log(`\n通过 ${pass} / ${cases.length}，失败 ${fail}`);
process.exit(fail === 0 ? 0 : 1);
