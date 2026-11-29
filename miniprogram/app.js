const store = require("./utils/store");

App({
  globalData: {
    profile: null,
    unread: 0,
  },

  onLaunch() {
    // 第一次启动时写入演示数据，之后直接读缓存
    this.globalData.profile = store.getProfile();
    this.refreshBadge();
  },

  onShow() {
    this.refreshBadge();
  },

  /** 当前身份 + 未读角标，页面 onShow 时调用 */
  refreshBadge() {
    const profile = store.getProfile();
    this.globalData.profile = profile;
    const n = store.unreadCount();
    this.globalData.unread = n;
    if (n > 0) {
      wx.setTabBarBadge({
        index: 2,
        text: n > 99 ? "99+" : String(n),
        fail: function () {},
      });
    } else {
      wx.removeTabBarBadge({ index: 2, fail: function () {} });
    }
    return profile;
  },
});
