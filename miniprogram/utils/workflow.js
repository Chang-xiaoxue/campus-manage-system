/**
 * 统一状态机（与 Web 端 src/lib/workflow/states.ts、guard.ts 同源）
 *
 * 四类业务（检查问题 / 报修 / 投诉 / 隐患）共用一套状态与动作，
 * 差异只在"谁能做"和"必填什么"。两端规则必须保持一致，
 * 否则同一个工单在手机上能点、在后台点不动，答辩会被问住。
 */

const ROLE = {
  STAFF: "STAFF",
  PROPERTY: "PROPERTY",
  COMMUNITY: "COMMUNITY",
  LEADER: "LEADER",
};

const ROLE_LABEL = {
  STAFF: "教职工 / 学生",
  PROPERTY: "物业人员",
  COMMUNITY: "社区处 / 后勤",
  LEADER: "领导",
};

const ROLE_SHORT = {
  STAFF: "师生",
  PROPERTY: "物业",
  COMMUNITY: "社区处",
  LEADER: "领导",
};

const STATUS = {
  PENDING: "PENDING",
  ASSIGNED: "ASSIGNED",
  PROCESSING: "PROCESSING",
  CONFIRMING: "CONFIRMING",
  DONE: "DONE",
  ARCHIVED: "ARCHIVED",
};

const STATUS_LABEL = {
  PENDING: "待受理",
  ASSIGNED: "已派单",
  PROCESSING: "处置中",
  CONFIRMING: "待确认",
  DONE: "已完成",
  ARCHIVED: "已归档",
};

const TYPE = {
  INSPECT_ISSUE: "INSPECT_ISSUE",
  REPAIR: "REPAIR",
  COMPLAINT: "COMPLAINT",
  SAFETY: "SAFETY",
};

const TYPE_LABEL = {
  INSPECT_ISSUE: "检查问题",
  REPAIR: "维修报修",
  COMPLAINT: "投诉建议",
  SAFETY: "安全隐患",
};

const TYPE_DESC = {
  INSPECT_ISSUE: "物业检查扣分生成，须限期整改",
  REPAIR: "室内零星维修由物业处理，室外公共部分转社区处",
  COMPLAINT: "针对物业及社区服务提出，处理结果须回评",
  SAFETY: "消防通道堵塞、电动车进楼、设施隐患",
};

const PRIORITY_LABEL = {
  LOW: "低",
  NORMAL: "普通",
  HIGH: "高",
  URGENT: "紧急",
};

/** 每类业务的专属字段，与 Web 端 TYPE_CONFIG.fields 一致 */
const TYPE_FIELDS = {
  INSPECT_ISSUE: [
    { name: "category", label: "问题分类", type: "select", required: true, options: ["卫生保洁", "垃圾清运", "环境秩序", "消防通道"] },
    { name: "requirement", label: "整改要求", type: "textarea", placeholder: "例如：3 日内完成东侧楼道杂物清运" },
  ],
  REPAIR: [
    { name: "repairType", label: "维修类型", type: "select", required: true, options: ["水电", "门窗", "墙面地面", "公共设施", "电梯", "其他"] },
    { name: "indoor", label: "所属范围", type: "select", required: true, options: ["室内（物业）", "室外公共（社区处）"] },
  ],
  COMPLAINT: [
    { name: "complaintType", label: "反馈类型", type: "select", required: true, options: ["投诉", "意见建议", "咨询"] },
  ],
  SAFETY: [
    { name: "hazardType", label: "隐患类型", type: "select", required: true, options: ["消防通道堵塞", "电动车违规", "设施安全隐患", "其他"] },
    { name: "riskLevel", label: "风险等级", type: "select", required: true, options: ["一般", "较大", "重大"] },
  ],
};

const TYPE_META = {
  INSPECT_ISSUE: { priority: "HIGH", slaHours: 72, createRoles: ["COMMUNITY", "PROPERTY"] },
  REPAIR: { priority: "NORMAL", slaHours: 24, createRoles: ["STAFF", "PROPERTY", "COMMUNITY"] },
  COMPLAINT: { priority: "NORMAL", slaHours: 72, createRoles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"] },
  SAFETY: { priority: "URGENT", slaHours: 12, createRoles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"] },
};

const ACTIONS = {
  CREATE: { label: "创建", from: [], to: "PENDING", roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"], requires: ["title", "desc"], tone: "primary" },
  ASSIGN: { label: "派单", from: ["PENDING"], to: "ASSIGNED", roles: ["COMMUNITY", "PROPERTY"], requires: ["assigneeId"], tone: "primary" },
  START: { label: "开始处置", from: ["ASSIGNED"], to: "PROCESSING", roles: ["PROPERTY"], requires: [], tone: "primary" },
  REPLY: { label: "回复处理结果", from: ["PROCESSING"], to: "CONFIRMING", roles: ["PROPERTY"], requires: ["note"], requirePhoto: true, tone: "success" },
  TRANSFER: { label: "转办", from: ["PENDING", "ASSIGNED", "PROCESSING"], to: "ASSIGNED", roles: ["PROPERTY", "COMMUNITY"], requires: ["deptId", "note"], tone: "default" },
  RETURN: { label: "退回", from: ["ASSIGNED", "PROCESSING"], to: "PENDING", roles: ["PROPERTY", "COMMUNITY"], requires: ["note"], tone: "danger" },
  CONFIRM: { label: "确认完成", from: ["CONFIRMING"], to: "DONE", roles: ["STAFF", "COMMUNITY", "LEADER"], requires: [], tone: "success" },
  ARCHIVE: { label: "归档", from: ["DONE"], to: "ARCHIVED", roles: ["COMMUNITY", "LEADER"], requires: [], tone: "default" },
  COMMENT: { label: "补充说明", from: [], to: null, roles: ["STAFF", "PROPERTY", "COMMUNITY", "LEADER"], requires: ["note"], tone: "default" },
};

/**
 * 流转校验（纯函数）
 * 返回 { ok, reason }，不做任何写入。
 */
function canTransit(ticket, action, actor) {
  const def = ACTIONS[action];
  if (!def) return { ok: false, reason: "未知操作" };

  const current = ticket.status;
  if (def.from.length > 0 && def.from.indexOf(current) < 0) {
    return { ok: false, reason: "当前状态不允许执行「" + def.label + "」" };
  }
  if (def.roles.indexOf(actor.role) < 0) {
    return { ok: false, reason: "当前角色无权执行「" + def.label + "」" };
  }

  // 归属级校验：角色对了还得是"这一单的责任人"
  // assigneeId 为 undefined 表示调用方没提供，跳过；为 null 表示确实无人认领
  if (ticket.assigneeId !== undefined) {
    const assigned = ticket.assigneeId;
    if (action === "START" || action === "REPLY") {
      if (assigned !== actor.id) {
        return { ok: false, reason: "只有该工单的责任人可执行「" + def.label + "」" };
      }
    }
    if ((action === "TRANSFER" || action === "RETURN") && actor.role === "PROPERTY") {
      if (typeof assigned === "string" && assigned !== actor.id) {
        return { ok: false, reason: "该工单属于其他责任人，无法执行「" + def.label + "」" };
      }
    }
  }

  if (action === "CONFIRM") {
    const isCreator = ticket.creatorId === actor.id;
    const canProxy = actor.role === "COMMUNITY" || actor.role === "LEADER";
    if (!isCreator && !canProxy) return { ok: false, reason: "只有发起人可以确认完成" };
  }

  return { ok: true };
}

/** 某状态下可执行的动作（不含创建） */
function actionsForStatus(status) {
  return Object.keys(ACTIONS).filter(function (k) {
    if (k === "CREATE") return false;
    if (k === "COMMENT") return true;
    return ACTIONS[k].from.indexOf(status) >= 0;
  });
}

/** 按角色返回可发起的业务类型 */
function creatableTypes(role) {
  return Object.keys(TYPE_META).filter(function (t) {
    return TYPE_META[t].createRoles.indexOf(role) >= 0;
  });
}

/** 状态对应的样式后缀，配合 wxss 里的 .st-xxx */
function statusTone(status) {
  return String(status || "").toLowerCase();
}

module.exports = {
  ROLE,
  ROLE_LABEL,
  ROLE_SHORT,
  STATUS,
  STATUS_LABEL,
  TYPE,
  TYPE_LABEL,
  TYPE_DESC,
  TYPE_FIELDS,
  TYPE_META,
  PRIORITY_LABEL,
  ACTIONS,
  canTransit,
  actionsForStatus,
  creatableTypes,
  statusTone,
};
