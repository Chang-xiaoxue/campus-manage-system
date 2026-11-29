const store = require("../../utils/store");
const WF = require("../../utils/workflow");

Page({
  data: {
    id: "",
    ticket: null,
    beforePhotos: [],
    afterPhotos: [],
    progress: 0,
    progressTone: "ok",
    progressText: "",
    // 弹层
    sheet: false,
    action: "",
    actionLabel: "",
    sheetTip: "",
    need: null,
    note: "",
    photos: [],
    assignees: [],
    assigneeNames: [],
    assigneeIndex: -1,
  },

  onLoad(query) {
    this.setData({ id: (query && query.id) || "" });
    this.load();
  },

  onShow() {
    if (this.data.id) this.load();
  },

  load() {
    const t = store.getTicketView(this.data.id);
    if (!t) {
      wx.showToast({ title: "工单不存在", icon: "none" });
      return;
    }

    const before = [];
    const after = [];
    for (let i = 0; i < t.logs.length; i++) {
      const l = t.logs[i];
      if (l.stage === "BEFORE") l.photos.forEach(function (p) { before.push(p); });
      if (l.stage === "AFTER") l.photos.forEach(function (p) { after.push(p); });
    }

    const now = Date.now();
    let pct = 0;
    let tone = "ok";
    let text = "";
    if (t.status === "DONE" || t.status === "ARCHIVED") {
      pct = 100;
      text = "已办结";
      tone = "done";
    } else if (t.dueAt && t.dueAt > t.createdAt) {
      pct = Math.round(((now - t.createdAt) / (t.dueAt - t.createdAt)) * 100);
      if (pct < 0) pct = 0;
      if (pct > 100) pct = 100;
      tone = pct >= 100 ? "over" : pct >= 70 ? "warn" : "ok";
      text = t.dueText;
    }

    const sales = store.listProfiles().filter(function (p) {
      return p.role === "PROPERTY";
    });

    this.setData({
      ticket: t,
      beforePhotos: before,
      afterPhotos: after,
      progress: pct,
      progressTone: tone,
      progressText: text,
      assignees: sales,
      assigneeNames: sales.map(function (p) { return p.name + " · " + p.dept; }),
    });
  },

  onAction(e) {
    const key = e.currentTarget.dataset.key;
    const acts = this.data.ticket.actions;
    let act = null;
    for (let i = 0; i < acts.length; i++) {
      if (acts[i].key === key) act = acts[i];
    }
    if (!act) return;

    if (!act.need.note && !act.need.photo && !act.need.assignee) {
      const that = this;
      wx.showModal({
        title: act.label,
        content: act.need.text,
        confirmText: "确定",
        success(res) {
          if (res.confirm) that.doTransit(key, {});
        },
      });
      return;
    }

    this.setData({
      sheet: true,
      action: key,
      actionLabel: act.label,
      sheetTip: act.need.text,
      need: act.need,
      note: "",
      photos: [],
      assigneeIndex: act.need.assignee ? 0 : -1,
    });
  },

  closeSheet() {
    this.setData({ sheet: false });
  },

  noop() {},

  onNote(e) {
    this.setData({ note: e.detail.value });
  },

  onAssignee(e) {
    this.setData({ assigneeIndex: Number(e.detail.value) });
  },

  addPhoto() {
    const that = this;
    wx.chooseMedia({
      count: 3,
      mediaType: ["image"],
      sourceType: ["camera", "album"],
      sizeType: ["compressed"],
      success(res) {
        const saved = res.tempFiles.map(function (f) {
          return store.savePhoto(f.tempFilePath);
        });
        that.setData({ photos: that.data.photos.concat(saved) });
      },
      fail() {
        wx.showToast({ title: "未取到照片，可用示例图", icon: "none" });
      },
    });
  },

  useDemo() {
    const pool = ["/images/demo-after-1.png", "/images/demo-after-2.png", "/images/demo-after-3.png"];
    const n = this.data.photos.length;
    this.setData({ photos: this.data.photos.concat([pool[n % pool.length]]) });
  },

  removePhoto(e) {
    const i = Number(e.currentTarget.dataset.index);
    const photos = this.data.photos.slice();
    photos.splice(i, 1);
    this.setData({ photos: photos });
  },

  previewPhoto(e) {
    wx.previewImage({ current: e.currentTarget.dataset.src, urls: this.data.photos });
  },

  previewLog(e) {
    const src = e.currentTarget.dataset.src;
    let urls = e.currentTarget.dataset.urls;
    // dataset 传数组在不同基础库下可能退化成字符串，兜底成单图预览
    if (!Array.isArray(urls) || urls.length === 0) urls = [src];
    wx.previewImage({ current: src, urls: urls });
  },

  confirmAction() {
    const key = this.data.action;
    const need = this.data.need;
    const payload = {};

    if (need.note) {
      if (!this.data.note.trim()) {
        wx.showToast({ title: "请填写说明", icon: "none" });
        return;
      }
      payload.note = this.data.note.trim();
    }
    if (need.photo) {
      if (this.data.photos.length === 0) {
        wx.showToast({ title: "请上传整改后照片", icon: "none" });
        return;
      }
      payload.photos = this.data.photos;
    }
    if (need.assignee) {
      if (this.data.assigneeIndex < 0) {
        wx.showToast({ title: "请选择承接人", icon: "none" });
        return;
      }
      const p = this.data.assignees[this.data.assigneeIndex];
      payload.assigneeId = p.id;
      payload.assigneeName = p.name;
    }

    this.doTransit(key, payload);
  },

  doTransit(key, payload) {
    const label = WF.ACTIONS[key] ? WF.ACTIONS[key].label : "操作";
    const res = store.transit(this.data.id, key, payload);
    if (!res.ok) {
      wx.showToast({ title: res.message, icon: "none" });
      return;
    }
    this.setData({ sheet: false });
    wx.showToast({ title: "已" + label, icon: "success" });
    this.load();
    getApp().refreshBadge();
  },

  goBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack();
    } else {
      wx.switchTab({ url: "/pages/tickets/tickets" });
    }
  },
});
