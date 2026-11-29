const store = require("../../utils/store");

Page({
  data: {
    scope: "todo",
    type: "ALL",
    keyword: "",
    list: [],
    total: 0,
    scopeTabs: [
      { key: "todo", label: "待我处理" },
      { key: "mine", label: "我上报" },
      { key: "all", label: "全部" },
    ],
    typeTabs: [
      { key: "ALL", label: "全部类型" },
      { key: "REPAIR", label: "维修报修" },
      { key: "COMPLAINT", label: "投诉建议" },
      { key: "SAFETY", label: "安全隐患" },
      { key: "INSPECT_ISSUE", label: "检查问题" },
    ],
    scopeLabel: "待我处理",
  },

  onLoad(query) {
    if (query && query.scope) {
      this.setData({ scope: query.scope });
    }
  },

  onShow() {
    getApp().refreshBadge();
    this.load();
  },

  onPullDownRefresh() {
    this.load();
    wx.stopPullDownRefresh();
  },

  load() {
    const list = store.listTickets({
      scope: this.data.scope,
      type: this.data.type,
      keyword: this.data.keyword,
    });
    let label = "待我处理";
    for (let i = 0; i < this.data.scopeTabs.length; i++) {
      if (this.data.scopeTabs[i].key === this.data.scope) label = this.data.scopeTabs[i].label;
    }
    this.setData({ list: list, total: list.length, scopeLabel: label });
  },

  onScope(e) {
    this.setData({ scope: e.currentTarget.dataset.key }, this.load);
  },

  onType(e) {
    this.setData({ type: e.currentTarget.dataset.key }, this.load);
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value }, this.load);
  },

  goDetail(e) {
    wx.navigateTo({ url: "/pages/ticket-detail/ticket-detail?id=" + e.currentTarget.dataset.id });
  },

  goCreate() {
    wx.navigateTo({ url: "/pages/create/create" });
  },
});
