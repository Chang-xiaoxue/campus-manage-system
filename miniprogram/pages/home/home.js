const store = require("../../utils/store");
const WF = require("../../utils/workflow");

/** 快捷上报入口，按角色可发起的类型过滤后再展示 */
const QUICK_ALL = [
  { type: "REPAIR", label: "维修报修", desc: "水电门窗、公共设施", color: "#2563eb", soft: "#eff4ff", mark: "修" },
  { type: "COMPLAINT", label: "投诉建议", desc: "服务态度、管理问题", color: "#7c3aed", soft: "#f5f0ff", mark: "诉" },
  { type: "SAFETY", label: "安全隐患", desc: "消防通道、电动车", color: "#dc2626", soft: "#fef0f0", mark: "隐" },
];

Page({
  data: {
    profile: null,
    greeting: "你好",
    dateText: "",
    stats: null,
    todo: [],
    zones: [],
    avg: 0,
    unread: 0,
    roleShort: "",
    quickItems: QUICK_ALL,
  },

  onShow() {
    this.load();
  },

  onPullDownRefresh() {
    this.load();
    wx.stopPullDownRefresh();
  },

  load() {
    const app = getApp();
    const profile = app.refreshBadge();
    const stats = store.getStats();
    const todo = store.todoFor().slice(0, 3);
    const zones = store.listZones();
    const avg = store.zoneAvg();

    // 快捷入口按角色过滤：领导不能发起维修报修，别让他点进去再被拦
    const quickItems = QUICK_ALL.filter(function (q) {
      return WF.TYPE_META[q.type].createRoles.indexOf(profile.role) >= 0;
    });

    const d = new Date();
    const week = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][d.getDay()];
    const hour = d.getHours();
    let greeting = "下午好";
    if (hour < 6) greeting = "凌晨好";
    else if (hour < 11) greeting = "上午好";
    else if (hour < 13) greeting = "中午好";
    else if (hour < 18) greeting = "下午好";
    else greeting = "晚上好";

    this.setData({
      profile: profile,
      roleShort: WF.ROLE_SHORT[profile.role] || "",
      greeting: greeting,
      dateText: d.getMonth() + 1 + " 月 " + d.getDate() + " 日 · " + week,
      stats: stats,
      todo: todo,
      zones: zones,
      avg: avg,
      unread: app.globalData.unread,
      quickItems: quickItems,
    });
  },

  goDetail(e) {
    wx.navigateTo({ url: "/pages/ticket-detail/ticket-detail?id=" + e.currentTarget.dataset.id });
  },

  goTickets() {
    wx.switchTab({ url: "/pages/tickets/tickets" });
  },

  goCreate(e) {
    const type = e.currentTarget.dataset.type || "";
    wx.navigateTo({ url: "/pages/create/create?type=" + type });
  },

  goProfile() {
    wx.switchTab({ url: "/pages/profile/profile" });
  },

  goZones() {
    wx.navigateTo({ url: "/pages/tickets/tickets?scope=todo" });
  },
});
