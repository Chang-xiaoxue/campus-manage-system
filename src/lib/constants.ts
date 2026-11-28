/**
 * 全站常量与字典
 * SQLite 无原生 enum，所有枚举以此文件为准，DB 存字符串。
 */

export const ROLE = {
  STAFF: "STAFF",
  PROPERTY: "PROPERTY",
  COMMUNITY: "COMMUNITY",
  LEADER: "LEADER",
} as const;
export type Role = (typeof ROLE)[keyof typeof ROLE];

export const ROLE_LABEL: Record<Role, string> = {
  STAFF: "教职工 / 学生",
  PROPERTY: "物业人员",
  COMMUNITY: "社区处 / 后勤",
  LEADER: "领导",
};

export const ROLE_SHORT: Record<Role, string> = {
  STAFF: "师生",
  PROPERTY: "物业",
  COMMUNITY: "社区处",
  LEADER: "领导",
};

/** 工单状态（统一状态机，七类业务共用） */
export const STATUS = {
  PENDING: "PENDING",
  ASSIGNED: "ASSIGNED",
  PROCESSING: "PROCESSING",
  CONFIRMING: "CONFIRMING",
  DONE: "DONE",
  ARCHIVED: "ARCHIVED",
} as const;
export type TicketStatus = (typeof STATUS)[keyof typeof STATUS];

export const STATUS_LABEL: Record<TicketStatus, string> = {
  PENDING: "待受理",
  ASSIGNED: "已派单",
  PROCESSING: "处置中",
  CONFIRMING: "待确认",
  DONE: "已完成",
  ARCHIVED: "已归档",
};

export const STATUS_STYLE: Record<TicketStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  ASSIGNED: "bg-blue-50 text-blue-700 ring-blue-200",
  PROCESSING: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  CONFIRMING: "bg-purple-50 text-purple-700 ring-purple-200",
  DONE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  ARCHIVED: "bg-slate-100 text-slate-600 ring-slate-200",
};

/** 工单类型：一套引擎的七种实例 */
export const TICKET_TYPE = {
  INSPECT_ISSUE: "INSPECT_ISSUE",
  REPAIR: "REPAIR",
  COMPLAINT: "COMPLAINT",
  SAFETY: "SAFETY",
} as const;
export type TicketType = (typeof TICKET_TYPE)[keyof typeof TICKET_TYPE];

export const TICKET_TYPE_LABEL: Record<TicketType, string> = {
  INSPECT_ISSUE: "检查发现问题",
  REPAIR: "维修报修",
  COMPLAINT: "投诉建议",
  SAFETY: "安全隐患",
};

/** 优先级 */
export const PRIORITY = {
  LOW: "LOW",
  NORMAL: "NORMAL",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;
export type Priority = (typeof PRIORITY)[keyof typeof PRIORITY];

export const PRIORITY_LABEL: Record<Priority, string> = {
  LOW: "低",
  NORMAL: "普通",
  HIGH: "高",
  URGENT: "紧急",
};

export const PRIORITY_STYLE: Record<Priority, string> = {
  LOW: "bg-slate-100 text-slate-600",
  NORMAL: "bg-slate-100 text-slate-700",
  HIGH: "bg-orange-50 text-orange-700",
  URGENT: "bg-red-50 text-red-700",
};

/** 检查评价等级（四色） */
export const LEVEL = {
  A: "A",
  B: "B",
  C: "C",
  D: "D",
} as const;
export type Level = (typeof LEVEL)[keyof typeof LEVEL];

export const LEVEL_LABEL: Record<Level, string> = {
  A: "优秀",
  B: "良好",
  C: "一般",
  D: "差",
};

/** 四色：A 绿 / B 蓝 / C 橙 / D 红 */
export const LEVEL_COLOR: Record<Level, string> = {
  A: "#16a34a",
  B: "#2563eb",
  C: "#f59e0b",
  D: "#dc2626",
};

export const LEVEL_SOFT: Record<Level, string> = {
  A: "#dcfce7",
  B: "#dbeafe",
  C: "#fef3c7",
  D: "#fee2e2",
};

/** 等级阈值（可在后台配置，原型期固定） */
export const LEVEL_THRESHOLD = { A: 90, B: 75, C: 60 };

/** 检查项分类 */
export const INSPECT_CATEGORY = [
  "卫生保洁",
  "垃圾清运",
  "环境秩序",
  "消防通道",
] as const;

/** 日常工作登记分类 */
export const WORKLOG_CATEGORY = [
  "勘查现场",
  "矛盾调解",
  "电梯更新",
  "接洽来访",
  "其他",
] as const;

/** 安全工作类型 */
export const SAFETY_TYPE = [
  "安全宣传",
  "消防通道清理",
  "应急演练",
  "隐患排查",
  "重点人群走访",
] as const;

/* ───────────────────────── 后台配置字典 ───────────────────────── */

/** 部门类型：决定部门在派单下拉里的归类 */
export const DEPT_TYPE = {
  PROPERTY: "PROPERTY",
  COMMUNITY: "COMMUNITY",
  LOGISTICS: "LOGISTICS",
  OTHER: "OTHER",
} as const;
export type DeptType = (typeof DEPT_TYPE)[keyof typeof DEPT_TYPE];

export const DEPT_TYPE_LABEL: Record<DeptType, string> = {
  PROPERTY: "物业公司",
  COMMUNITY: "社区处",
  LOGISTICS: "后勤保障",
  OTHER: "其他",
};

/** 维修标准公示的版块（后台可增改条目，版块本身固定） */
export const STANDARD_MODULE = ["零星维修", "大修基金"] as const;
export type StandardModule = (typeof STANDARD_MODULE)[number];

/** 检查表可用分类（与 INSPECT_CATEGORY 同源，后台下拉使用） */
export const TEMPLATE_CATEGORY = INSPECT_CATEGORY;
