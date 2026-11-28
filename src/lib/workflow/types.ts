import type { Priority, Role, TicketType } from "@/lib/constants";

/**
 * 七类业务的表单配置
 * 新增一种业务 = 在此加一条配置，不需要写新的流程代码。
 */

export interface FieldDef {
  name: string;
  label: string;
  type: "text" | "textarea" | "select" | "number";
  required?: boolean;
  placeholder?: string;
  options?: string[];
  hint?: string;
}

export interface TicketTypeConfig {
  label: string;
  /** 一句话说明，列表页与详情页展示 */
  desc: string;
  defaultPriority: Priority;
  /** 默认处理时限（小时） */
  defaultSlaHours: number;
  /** 允许发起该业务的角色 */
  createRoles: Role[];
  /** 除通用字段（标题/描述/位置）外的业务专属字段 */
  fields: FieldDef[];
}

export const TYPE_CONFIG: Record<TicketType, TicketTypeConfig> = {
  INSPECT_ISSUE: {
    label: "检查发现问题",
    desc: "由物业检查评价扣分自动生成，须限期整改",
    defaultPriority: "HIGH",
    defaultSlaHours: 72,
    createRoles: ["COMMUNITY", "PROPERTY"],
    fields: [
      {
        name: "category",
        label: "问题分类",
        type: "select",
        required: true,
        options: ["卫生保洁", "垃圾清运", "环境秩序", "消防通道"],
      },
      {
        name: "requirement",
        label: "整改要求",
        type: "textarea",
        placeholder: "例如：3 日内完成东侧楼道杂物清运，并上传整改后照片",
      },
    ],
  },
  REPAIR: {
    label: "维修报修",
    desc: "室内零星维修由物业处理，室外公共部分转社区处",
    defaultPriority: "NORMAL",
    defaultSlaHours: 24,
    createRoles: ["STAFF", "PROPERTY", "COMMUNITY"],
    fields: [
      {
        name: "repairType",
        label: "维修类型",
        type: "select",
        required: true,
        options: ["水电", "门窗", "墙面地面", "公共设施", "电梯", "其他"],
      },
      {
        name: "indoor",
        label: "所属范围",
        type: "select",
        required: true,
        options: ["室内（物业）", "室外公共（社区处）"],
        hint: "范围决定默认承接部门",
      },
    ],
  },
  COMPLAINT: {
    label: "投诉建议",
    desc: "教职工与学生针对物业及社区服务提出，处理结果须回评",
    defaultPriority: "NORMAL",
    defaultSlaHours: 72,
    createRoles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
    fields: [
      {
        name: "complaintType",
        label: "反馈类型",
        type: "select",
        required: true,
        options: ["投诉", "意见建议", "咨询"],
      },
    ],
  },
  SAFETY: {
    label: "安全隐患",
    desc: "消防通道堵塞、电动车进楼、设施隐患等",
    defaultPriority: "URGENT",
    defaultSlaHours: 12,
    createRoles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"],
    fields: [
      {
        name: "hazardType",
        label: "隐患类型",
        type: "select",
        required: true,
        options: ["消防通道堵塞", "电动车违规", "设施安全隐患", "其他"],
      },
      {
        name: "riskLevel",
        label: "风险等级",
        type: "select",
        required: true,
        options: ["一般", "较大", "重大"],
      },
    ],
  },
} as const;

/** 按角色返回可发起的业务类型 */
export function creatableTypes(role: Role): TicketType[] {
  return (Object.keys(TYPE_CONFIG) as TicketType[]).filter((t) =>
    TYPE_CONFIG[t].createRoles.includes(role)
  );
}
