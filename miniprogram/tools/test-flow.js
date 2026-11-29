#!/usr/bin/env node
/**
 * 业务流程测试
 *
 * 用内存存储替身跑真实的数据层，验证的是小程序端自己的状态机与权限，
 * 不是"看起来能点"。用法：node tools/test-flow.js
 */

const path = require("path");
const assert = require("assert");

/* ── wx 替身 ── */
const mem = {};
global.wx = {
  getStorageSync(k) {
    return mem[k];
  },
  setStorageSync(k, v) {
    mem[k] = v;
  },
  env: { USER_DATA_PATH: "/tmp" },
  getFileSystemManager() {
    throw new Error("no fs in test");
  },
};

const store = require(path.join(__dirname, "..", "utils", "store.js"));
const WF = require(path.join(__dirname, "..", "utils", "workflow.js"));

let pass = 0;
function ok(name) {
  pass += 1;
  console.log("  ✓ " + name);
}
function expect(cond, name) {
  assert.ok(cond, name);
  ok(name);
}

function as(role) {
  const p = store.listProfiles().filter((x) => x.role === role)[0];
  store.setProfile(p.id);
  return store.getProfile();
}

console.log("\n[1] 初始数据");
const stats0 = store.getStats();
expect(stats0.total === 8, "初始 8 条工单");
expect(store.listZones().length === 6, "6 个片区");
expect(store.getProfile().role === "STAFF", "默认身份为师生");

console.log("\n[2] 师生上报");
const staff = as("STAFF");
const created = store.createTicket({
  type: "REPAIR",
  title: "测试：楼道感应灯失灵",
  desc: "测试用例创建",
  zoneId: "z1",
  location: "1 号楼 2 层",
  priority: "NORMAL",
  fields: { repairType: "公共设施", indoor: "室内（物业）" },
  photos: [],
});
expect(created.ok, "创建成功");
expect(created.ticket.status === "PENDING", "新单进入待受理");
expect(created.ticket.logs.length === 1, "写入了创建日志");
expect(created.ticket.logs[0].action === "CREATE", "日志动作为 CREATE");

const noTitle = store.createTicket({ type: "REPAIR", title: "", desc: "x", zoneId: "z1", fields: {} });
expect(!noTitle.ok, "缺标题被拦下");

const noField = store.createTicket({
  type: "SAFETY",
  title: "x",
  desc: "y",
  zoneId: "z1",
  fields: {},
});
expect(!noField.ok, "缺必填业务字段被拦下");

console.log("\n[3] 权限：师生不能派单");
const id = created.ticket.id;
const assignByStaff = store.transit(id, "ASSIGN", { assigneeId: "u-prop", assigneeName: "王建国" });
expect(!assignByStaff.ok, "师生派单被拒（角色校验）");
expect(/无权|不允许/.test(assignByStaff.message), "拒绝原因是权限/状态而非崩溃");

console.log("\n[4] 社区处派单");
as("COMMUNITY");
const assign = store.transit(id, "ASSIGN", { assigneeId: "u-prop", assigneeName: "王建国" });
expect(assign.ok, "社区处派单成功");
expect(assign.ticket.status === "ASSIGNED", "状态变为已派单");
expect(assign.ticket.assigneeId === "u-prop", "责任人已写入");

console.log("\n[5] 物业处置");
as("PROPERTY");
const start = store.transit(id, "START", {});
expect(start.ok, "责任人开始处置");
expect(start.ticket.status === "PROCESSING", "状态变为处置中");

const replyNoPhoto = store.transit(id, "REPLY", { note: "已更换感应器" });
expect(!replyNoPhoto.ok, "无照片回复被拦下（影像留痕）");

const reply = store.transit(id, "REPLY", { note: "已更换感应器并测试", photos: ["/images/demo-after-1.png"] });
expect(reply.ok, "带照片回复成功");
expect(reply.ticket.status === "CONFIRMING", "状态变为待确认");
const lastLog = reply.ticket.logs[reply.ticket.logs.length - 1];
expect(lastLog.stage === "AFTER", "回复日志标记为整改后");

console.log("\n[6] 非责任人不能处置");
const other = store.listTickets({ scope: "all" }).filter((t) => t.id !== id && t.assigneeId === "u-prop" && t.status === "ASSIGNED")[0];
if (other) {
  // 换一个物业身份不存在，这里用"社区处扮演"验证角色校验
  as("COMMUNITY");
  const bad = store.transit(other.id, "START", {});
  expect(!bad.ok, "社区处点「开始处置」被拒（只有物业可做）");
} else {
  ok("（无同类样本，跳过）");
}

console.log("\n[7] 师生确认 + 社区处归档");
as("STAFF");
const confirm = store.transit(id, "CONFIRM", {});
expect(confirm.ok, "发起人确认完成");
expect(confirm.ticket.status === "DONE", "状态变为已完成");

as("COMMUNITY");
const archive = store.transit(id, "ARCHIVE", {});
expect(archive.ok, "社区处归档");
expect(archive.ticket.status === "ARCHIVED", "状态变为已归档");

const archiveAgain = store.transit(id, "ARCHIVE", {});
expect(!archiveAgain.ok, "重复归档被状态机拦下");

console.log("\n[8] 终态不可再操作");
as("PROPERTY");
const afterDone = store.transit(id, "START", {});
expect(!afterDone.ok, "已归档工单不能再开始处置");

console.log("\n[9] 详情视图");
const view = store.getTicketView(id);
expect(view.logs.length === 6, "时间线共 6 条（创建/派单/开始/回复/确认/归档）");
expect(view.logs[0].at <= view.logs[5].at, "日志按时间升序");
expect(view.actions.length >= 1, "至少有「补充说明」可用");

console.log("\n[10] 统计与消息");
const stats = store.getStats();
expect(stats.total === 9, "工单总数 +1");
expect(stats.archived >= 1, "归档数计入统计");
const unread = store.unreadCount();
expect(unread > 0, "产生了未读消息");
store.markAllRead();
expect(store.unreadCount() === 0, "全部已读后未读归零");

console.log("\n[11] 搜索与筛选");
as("STAFF");
const kw = store.listTickets({ scope: "all", keyword: "感应灯" });
expect(kw.length === 1, "按标题搜索命中 1 条");
const byType = store.listTickets({ scope: "all", type: "SAFETY" });
expect(byType.every((t) => t.type === "SAFETY"), "类型筛选只返回该类型");

console.log("\n[12] 重置");
store.reset();
expect(store.getStats().total === 8, "重置后回到 8 条");

console.log("\n全部通过：" + pass + " 项\n");
