const store = require("../../utils/store");
const WF = require("../../utils/workflow");

const PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"];
const PRIORITY_TEXT = ["低", "普通", "高", "紧急"];

Page({
  data: {
    profile: null,
    types: [],
    type: "",
    typeLabel: "",
    typeDesc: "",
    fields: [],
    title: "",
    desc: "",
    location: "",
    zones: [],
    zoneNames: [],
    zoneIndex: -1,
    priorities: PRIORITY_TEXT,
    priorityIndex: 1,
    photos: [],
    submitting: false,
    tip: "",
  },

  onLoad(query) {
    const profile = store.getProfile();
    const all = WF.creatableTypes(profile.role);
    const types = all.map(function (t) {
      return { key: t, label: WF.TYPE_LABEL[t], desc: WF.TYPE_DESC[t] };
    });

    let initial = types.length ? types[0].key : "REPAIR";
    const q = query || {};
    if (q.type && all.indexOf(q.type) >= 0) initial = q.type;

    const zones = store.listZones();
    this.setData({
      profile: profile,
      types: types,
      zones: zones,
      zoneNames: zones.map(function (z) {
        return z.name;
      }),
    });
    this.applyType(initial);
  },

  applyType(type) {
    const defs = (WF.TYPE_FIELDS[type] || []).map(function (f) {
      return Object.assign({}, f, { value: "", index: -1 });
    });
    const meta = WF.TYPE_META[type];
    this.setData({
      type: type,
      typeLabel: WF.TYPE_LABEL[type],
      typeDesc: WF.TYPE_DESC[type],
      fields: defs,
      priorityIndex: PRIORITIES.indexOf(meta.priority) >= 0 ? PRIORITIES.indexOf(meta.priority) : 1,
    });
  },

  onType(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.type) return;
    this.applyType(key);
  },

  onTitle(e) {
    this.setData({ title: e.detail.value });
  },

  onDesc(e) {
    this.setData({ desc: e.detail.value });
  },

  onLocation(e) {
    this.setData({ location: e.detail.value });
  },

  onZone(e) {
    this.setData({ zoneIndex: Number(e.detail.value) });
  },

  onPriority(e) {
    this.setData({ priorityIndex: Number(e.detail.value) });
  },

  onFieldSelect(e) {
    const i = Number(e.currentTarget.dataset.index);
    const optIndex = Number(e.detail.value);
    const fields = this.data.fields.slice();
    fields[i].value = fields[i].options[optIndex];
    fields[i].index = optIndex;
    this.setData({ fields: fields });
  },

  onFieldInput(e) {
    const i = Number(e.currentTarget.dataset.index);
    const fields = this.data.fields.slice();
    fields[i].value = e.detail.value;
    this.setData({ fields: fields });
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
        that.setData({ photos: that.data.photos.concat(saved), tip: "" });
      },
      fail() {
        that.setData({ tip: "当前环境未取到照片，可点「用示例图」代替" });
      },
    });
  },

  /** 预览环境没有相机时，用内置示例图走完流程 */
  useDemo() {
    const pool = ["/images/demo-before-1.png", "/images/demo-before-2.png", "/images/demo-before-3.png"];
    const pick = pool[this.data.photos.length % pool.length];
    this.setData({ photos: this.data.photos.concat([pick]), tip: "" });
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

  submit() {
    if (this.data.submitting) return;

    if (!this.data.title.trim()) {
      wx.showToast({ title: "请填写标题", icon: "none" });
      return;
    }
    if (!this.data.desc.trim()) {
      wx.showToast({ title: "请描述具体情况", icon: "none" });
      return;
    }
    if (this.data.zoneIndex < 0) {
      wx.showToast({ title: "请选择所属片区", icon: "none" });
      return;
    }

    const fields = {};
    for (let i = 0; i < this.data.fields.length; i++) {
      const f = this.data.fields[i];
      if (f.value) fields[f.name] = f.value;
    }

    this.setData({ submitting: true });
    const zone = this.data.zones[this.data.zoneIndex];
    const res = store.createTicket({
      type: this.data.type,
      title: this.data.title,
      desc: this.data.desc,
      location: this.data.location || zone.name,
      zoneId: zone.id,
      priority: PRIORITIES[this.data.priorityIndex],
      fields: fields,
      photos: this.data.photos,
    });
    this.setData({ submitting: false });

    if (!res.ok) {
      wx.showToast({ title: res.message, icon: "none" });
      return;
    }

    wx.showToast({ title: "已提交", icon: "success", duration: 900 });
    setTimeout(function () {
      wx.redirectTo({ url: "/pages/ticket-detail/ticket-detail?id=" + res.ticket.id });
    }, 700);
  },
});
