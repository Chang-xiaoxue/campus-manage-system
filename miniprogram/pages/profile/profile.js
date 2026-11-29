const store = require("../../utils/store");
const WF = require("../../utils/workflow");

Page({
  data: {
    profile: null,
    roleLabel: "",
    profiles: [],
    stats: null,
    version: "1.0.0",
  },

  onShow() {
    getApp().refreshBadge();
    this.load();
  },

  load() {
    const profile = store.getProfile();
    const all = store.listProfiles().map(function (p) {
      return Object.assign({}, p, { roleShort: WF.ROLE_SHORT[p.role] });
    });

    const mine = store.listTickets({ scope: "mine" });
    const todo = store.todoFor();
    const allStats = store.getStats();

    this.setData({
      profile: profile,
      roleLabel: WF.ROLE_SHORT[profile.role] || "",
      profiles: all,
      stats: {
        mine: mine.length,
        todo: todo.length,
        closed: allStats.closed,
        overdue: allStats.overdue,
      },
    });
  },

  switchRole(e) {
    const id = e.currentTarget.dataset.id;
    if (id === this.data.profile.id) return;
    store.setProfile(id);
    getApp().refreshBadge();
    this.load();
    wx.showToast({ title: "已切换身份", icon: "none" });
    wx.vibrateShort({ type: "light", fail: function () {} });
  },

  about() {
    wx.showModal({
      title: "关于这个原型",
      content: "校园数智化管理平台移动端，课程设计演示原型。工单类型、状态流转、角色权限与 Web 管理后台同源，数据存在本机缓存，不涉及真实账号。",
      showCancel: false,
      confirmText: "知道了",
    });
  },

  reset() {
    wx.showModal({
      title: "清空演示数据",
      content: "会删除本机所有工单和消息，恢复到初始的 8 条演示数据。",
      confirmText: "清空",
      confirmColor: "#dc2626",
      success(res) {
        if (!res.confirm) return;
        store.reset();
        getApp().refreshBadge();
        wx.showToast({ title: "已恢复初始数据", icon: "none" });
        const pages = getCurrentPages();
        const page = pages[pages.length - 1];
        if (page && page.load) page.load();
      },
    });
  },
});
