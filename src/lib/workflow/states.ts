import type { Role, TicketStatus } from "@/lib/constants";

/**
 * 统一状态机定义
 * 四类业务（检查问题 / 报修 / 投诉 / 隐患）共用这一个状态机，
 * 差异只在「谁能做」和「必填什么」。
 */

export type ActionName =
  | "CREATE"
  | "ASSIGN"
  | "START"
  | "REPLY"
  | "TRANSFER"
  | "RETURN"
  | "CONFIRM"
  | "ARCHIVE"
  | "COMMENT";

export interface ActionDef {
  /** 动作中文名 */
  label: string;
  /** 允许的源状态；空数组表示任意状态 */
  from: TicketStatus[];
  /** 目标状态；null 表示不改变状态 */
  to: TicketStatus | null;
  /** 允许执行的角色 */
  roles: Role[];
  /** payload 必填字段 */
  requires: string[];
  /** 是否要求至少一张照片 */
  requirePhoto?: boolean;
  /** 按钮色调 */
  tone: "primary" | "default" | "danger" | "success";
}

export const ACTIONS: Record<ActionName, ActionDef> = {
  CREATE: {
    label: "创建",
    from: [],
    to: "PENDING",
    roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
    requires: ["title", "desc"],
    tone: "primary",
  },
  ASSIGN: {
    label: "派单",
    from: ["PENDING"],
    to: "ASSIGNED",
    roles: ["COMMUNITY", "PROPERTY"],
    requires: ["assigneeId"],
    tone: "primary",
  },
  START: {
    label: "开始处置",
    from: ["ASSIGNED"],
    to: "PROCESSING",
    roles: ["PROPERTY"],
    requires: [],
    tone: "primary",
  },
  REPLY: {
    label: "回复处理结果",
    from: ["PROCESSING"],
    to: "CONFIRMING",
    roles: ["PROPERTY"],
    requires: ["note"],
    /** 必须带整改后照片：没有影像的"已完成"无法验收 */
    requirePhoto: true,
    tone: "success",
  },
  TRANSFER: {
    label: "转办",
    from: ["PENDING", "ASSIGNED", "PROCESSING"],
    to: "ASSIGNED",
    roles: ["PROPERTY", "COMMUNITY"],
    requires: ["deptId", "note"],
    tone: "default",
  },
  RETURN: {
    label: "退回",
    from: ["ASSIGNED", "PROCESSING"],
    to: "PENDING",
    roles: ["PROPERTY", "COMMUNITY"],
    requires: ["note"],
    tone: "danger",
  },
  CONFIRM: {
    label: "确认完成",
    from: ["CONFIRMING"],
    to: "DONE",
    roles: ["STAFF", "COMMUNITY", "LEADER"],
    requires: [],
    tone: "success",
  },
  ARCHIVE: {
    label: "归档",
    from: ["DONE"],
    to: "ARCHIVED",
    roles: ["COMMUNITY", "LEADER"],
    requires: [],
    tone: "default",
  },
  COMMENT: {
    label: "补充说明",
    from: [],
    to: null,
    roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
    requires: ["note"],
    tone: "default",
  },
};

/** 每个状态下可执行的动作（用于渲染按钮） */
export function actionsForStatus(status: TicketStatus): ActionName[] {
  return (Object.keys(ACTIONS) as ActionName[]).filter((k) => {
    const a = ACTIONS[k];
    if (k === "CREATE") return false;
    if (k === "COMMENT") return true;
    return a.from.includes(status);
  });
}
