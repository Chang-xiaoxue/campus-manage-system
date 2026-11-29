const store = require("../../utils/store");

Page({
  data: {
    list: [],
    unread: 0,
    roleLabel: "",
  },

  onShow() {
    this.load();
  },

  load() {
    const app = getApp();
    const profile = app.refreshBadge();
    const list = store.listNotifications();
    const unread = list.filter(function (n) {
      return !n.read;
    }).length;
    this.setData({ list: list, unread: unread, roleLabel: profile.dept });

    // 进来就算看过：延迟标记，避免未读点一闪而过看不清
    const that = this;
    if (unread > 0) {
      clearTimeout(this._timer);
      this._timer = setTimeout(function () {
        store.markAllRead();
        getApp().refreshBadge();
        that.setData({ unread: 0 });
      }, 1600);
    }
  },

  onHide() {
    clearTimeout(this._timer);
  },

  onUnload() {
    clearTimeout(this._timer);
  },

  markAll() {
    store.markAllRead();
    getApp().refreshBadge();
    this.load();
    wx.showToast({ title: "已全部标为已读", icon: "none" });
  },

  goTicket(e) {
    wx.navigateTo({ url: "/pages/ticket-detail/ticket-detail?id=" + e.currentTarget.dataset.id });
  },
});
