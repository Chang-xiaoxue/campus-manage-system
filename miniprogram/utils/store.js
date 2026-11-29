/**
 * 本地数据层
 *
 * 所有页面只跟这一层打交道，不直接碰 wx.getStorageSync。
 * 以后接云端数据库时，只需要把 load/save 换成 cloud.database.from('tickets')，
 * 页面代码不用动 —— 这也是当初把读写收在一个文件里的原因。
 */

const WF = require("./workflow");
const F = require("./format");
const seedBuilder = require("./seed");

const KEY = "campus.state.v2";
const LEVEL_COLOR = { A: "#16a34a", B: "#2563eb", C: "#f59e0b", D: "#dc2626" };
const LEVEL_SOFT = { A: "#dcfce7", B: "#dbeafe", C: "#fef3c7", D: "#fee2e2" };
const LEVEL_LABEL = { A: "优秀", B: "良好", C: "一般", D: "差" };

function levelOf(score) {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "D";
}

function read() {
  try {
    const raw = wx.getStorageSync(KEY);
    if (raw && raw.version === 2) return raw;
  } catch (e) {
    // 存储异常按首次进入处理，不阻塞用户
  }
  const fresh = seedBuilder.buildSeed(Date.now());
  write(fresh);
  return fresh;
}

function write(state) {
  try {
    wx.setStorageSync(KEY, state);
  } catch (e) {
    wx.showToast({ title: "本地存储失败", icon: "none" });
  }
}

function reset() {
  const fresh = seedBuilder.buildSeed(Date.now());
  write(fresh);
  return fresh;
}

/* ───────────── 身份 ───────────── */

function listProfiles() {
  return read().profiles;
}

function getProfile() {
  const s = read();
  let p = null;
  for (let i = 0; i < s.profiles.length; i++) {
    if (s.profiles[i].id === s.profileId) p = s.profiles[i];
  }
  return p || s.profiles[0];
}

function setProfile(id) {
  const s = read();
  s.profileId = id;
  write(s);
  return getProfile();
}

/* ───────────── 片区 ───────────── */

function listZones() {
  const s = read();
  return s.zones
    .map(function (z) {
      const lv = levelOf(z.score);
      return Object.assign({}, z, {
        level: lv,
        levelLabel: LEVEL_LABEL[lv],
        color: LEVEL_COLOR[lv],
        soft: LEVEL_SOFT[lv],
      });
    })
    .sort(function (a, b) {
      return b.score - a.score;
    });
}

function zoneAvg() {
  const zs = listZones();
  if (!zs.length) return 0;
  let sum = 0;
  for (let i = 0; i < zs.length; i++) sum += zs[i].score;
  return Math.round(sum / zs.length);
}

/* ───────────── 工单 ───────────── */

/** 把工单加工成页面直接能渲染的形状（WXML 里不能调函数） */
function decorate(t, profile, now) {
  const base = now || Date.now();
  const overdue =
    t.status !== "DONE" &&
    t.status !== "ARCHIVED" &&
    !!t.dueAt &&
    t.dueAt < base;

  const fieldLines = [];
  const defs = WF.TYPE_FIELDS[t.type] || [];
  for (let i = 0; i < defs.length; i++) {
    const v = t.fields && t.fields[defs[i].name];
    if (v) fieldLines.push({ label: defs[i].label, value: v });
  }

  return Object.assign({}, t, {
    typeLabel: WF.TYPE_LABEL[t.type] || t.type,
    statusLabel: WF.STATUS_LABEL[t.status] || t.status,
    statusTone: WF.statusTone(t.status),
    priorityLabel: WF.PRIORITY_LABEL[t.priority] || t.priority,
    priorityTone: String(t.priority || "").toLowerCase(),
    timeText: F.fromNow(t.createdAt, base),
    createdText: F.fmtTime(t.createdAt),
    dueText: F.dueText(t.dueAt, t.status, base),
    overdue: overdue,
    fieldLines: fieldLines,
    assigneeText: t.assigneeName || "待派单",
    photosCount: (t.photos || []).length,
  });
}

/** 角色视角下的"待我处理" */
function isMineToHandle(t, profile) {
  if (profile.role === "PROPERTY") {
    return t.assigneeId === profile.id && (t.status === "ASSIGNED" || t.status === "PROCESSING");
  }
  if (profile.role === "COMMUNITY" || profile.role === "LEADER") {
    return t.status === "PENDING" || t.status === "CONFIRMING";
  }
  // 师生：自己报的、还没闭环的
  return t.creatorId === profile.id && t.status !== "DONE" && t.status !== "ARCHIVED";
}

function listTickets(opts) {
  const o = opts || {};
  const s = read();
  const profile = getProfile();
  const now = Date.now();
  let arr = s.tickets.slice();

  if (o.scope === "todo") {
    arr = arr.filter(function (t) {
      return isMineToHandle(t, profile);
    });
  } else if (o.scope === "mine") {
    arr = arr.filter(function (t) {
      return t.creatorId === profile.id;
    });
  }
  if (o.type && o.type !== "ALL") {
    arr = arr.filter(function (t) {
      return t.type === o.type;
    });
  }
  if (o.status && o.status !== "ALL") {
    arr = arr.filter(function (t) {
      return t.status === o.status;
    });
  }
  if (o.keyword) {
    const kw = String(o.keyword).trim();
    arr = arr.filter(function (t) {
      return t.title.indexOf(kw) >= 0 || t.code.indexOf(kw) >= 0;
    });
  }

  // 未闭环在前，再按创建时间倒序 —— 和后台列表一致
  arr.sort(function (a, b) {
    const ca = a.status === "DONE" || a.status === "ARCHIVED" ? 1 : 0;
    const cb = b.status === "DONE" || b.status === "ARCHIVED" ? 1 : 0;
    if (ca !== cb) return ca - cb;
    return b.createdAt - a.createdAt;
  });

  return arr.map(function (t) {
    return decorate(t, profile, now);
  });
}

function getTicketView(id) {
  const s = read();
  const profile = getProfile();
  const now = Date.now();
  for (let i = 0; i < s.tickets.length; i++) {
    if (s.tickets[i].id === id) {
      const t = decorate(s.tickets[i], profile, now);
      t.logs = t.logs
        .slice()
        .sort(function (a, b) {
          return a.at - b.at;
        })
        .map(function (l) {
          return Object.assign({}, l, {
            timeText: F.fmtTime(l.at),
            roleText: WF.ROLE_SHORT[l.byRole] || "",
          });
        });
      t.actions = availableActions(t, profile);
      t.canComment = true;
      return t;
    }
  }
  return null;
}

/**
 * 当前身份在这张单上能点的动作
 * TRANSFER（转办）只在后台做，手机端不提供 —— 转办要选部门，移动端做不干净。
 */
const MOBILE_ACTIONS = ["ASSIGN", "START", "REPLY", "RETURN", "CONFIRM", "ARCHIVE", "COMMENT"];
const ACTION_NEED = {
  ASSIGN: { note: false, photo: false, assignee: true, text: "选择承接人" },
  START: { note: false, photo: false, assignee: false, text: "确认到场开始处置？" },
  REPLY: { note: true, photo: true, assignee: false, text: "填写处理结果并上传整改后照片" },
  RETURN: { note: true, photo: false, assignee: false, text: "填写退回原因" },
  CONFIRM: { note: false, photo: false, assignee: false, text: "确认该工单已完成？" },
  ARCHIVE: { note: false, photo: false, assignee: false, text: "归档后不再出现在待办" },
  COMMENT: { note: true, photo: false, assignee: false, text: "补充说明" },
};

function availableActions(ticket, profile) {
  if (!profile) return [];
  const actor = { id: profile.id, role: profile.role, name: profile.name };
  const out = [];
  for (let i = 0; i < MOBILE_ACTIONS.length; i++) {
    const key = MOBILE_ACTIONS[i];
    const check = WF.canTransit(ticket, key, actor);
    if (check.ok) {
      out.push({
        key: key,
        label: WF.ACTIONS[key].label,
        tone: WF.ACTIONS[key].tone,
        need: ACTION_NEED[key],
      });
    }
  }
  return out;
}

function pushNotification(state, n) {
  state.notifications.unshift(n);
  if (state.notifications.length > 60) state.notifications.length = 60;
}

function createTicket(payload) {
  const s = read();
  const profile = getProfile();
  const now = Date.now();

  if (!payload.title || !payload.title.trim()) return { ok: false, message: "请填写标题" };
  if (!payload.desc || !payload.desc.trim()) return { ok: false, message: "请描述具体情况" };
  if (!payload.zoneId) return { ok: false, message: "请选择所属片区" };

  const meta = WF.TYPE_META[payload.type];
  if (!meta) return { ok: false, message: "未知的业务类型" };
  if (meta.createRoles.indexOf(profile.role) < 0) {
    return { ok: false, message: "当前身份不能发起该类型工单" };
  }

  const defs = WF.TYPE_FIELDS[payload.type] || [];
  for (let i = 0; i < defs.length; i++) {
    if (defs[i].required && !(payload.fields && payload.fields[defs[i].name])) {
      return { ok: false, message: "请选择「" + defs[i].label + "」" };
    }
  }

  s.seq += 1;
  const code = F.makeCode(now, s.seq);
  let zoneName = "";
  for (let i = 0; i < s.zones.length; i++) {
    if (s.zones[i].id === payload.zoneId) zoneName = s.zones[i].name;
  }

  const ticket = {
    id: code,
    code: code,
    type: payload.type,
    status: "PENDING",
    title: payload.title.trim(),
    desc: payload.desc.trim(),
    zoneId: payload.zoneId,
    zoneName: zoneName,
    location: payload.location || zoneName,
    priority: payload.priority || meta.priority,
    fields: payload.fields || {},
    creatorId: profile.id,
    creatorName: profile.name,
    assigneeId: null,
    assigneeName: "",
    createdAt: now,
    dueAt: now + meta.slaHours * 3600000,
    photos: payload.photos || [],
    logs: [
      {
        id: "lg-" + now,
        action: "CREATE",
        label: "创建",
        by: profile.name,
        byRole: profile.role,
        at: now,
        note: payload.note || "",
        stage: (payload.photos || []).length ? "BEFORE" : "NONE",
        photos: payload.photos || [],
      },
    ],
  };
  s.tickets.unshift(ticket);

  pushNotification(s, {
    id: "nt-" + now,
    ticketId: code,
    title: "新增" + WF.TYPE_LABEL[payload.type],
    body: ticket.title + "（" + zoneName + "），等待受理。",
    roles: ["PROPERTY", "COMMUNITY"],
    at: now,
    readBy: [],
  });

  write(s);
  return { ok: true, ticket: ticket };
}

/**
 * 唯一流转入口：校验 → 改状态 → 写日志 → 通知
 * 校验顺序与 Web 端 engine.ts 一致：状态/角色 → 必填 → 影像。
 */
function transit(id, action, payload) {
  const p = payload || {};
  const s = read();
  const profile = getProfile();
  const actor = { id: profile.id, role: profile.role, name: profile.name };

  let idx = -1;
  for (let i = 0; i < s.tickets.length; i++) {
    if (s.tickets[i].id === id) idx = i;
  }
  if (idx < 0) return { ok: false, message: "工单不存在" };

  const t = s.tickets[idx];
  const def = WF.ACTIONS[action];
  if (!def) return { ok: false, message: "未知操作" };

  const check = WF.canTransit(t, action, actor);
  if (!check.ok) return { ok: false, message: check.reason };

  for (let i = 0; i < def.requires.length; i++) {
    const key = def.requires[i];
    const val = p[key];
    if (val === undefined || val === null || val === "") {
      return { ok: false, message: "执行「" + def.label + "」缺少必填项：" + key };
    }
  }

  const photos = Array.isArray(p.photos) ? p.photos : [];
  if (def.requirePhoto && photos.length === 0) {
    return { ok: false, message: "执行「" + def.label + "」必须上传至少 1 张整改后照片，用于前后对比验收" };
  }

  const now = Date.now();
  if (def.to) t.status = def.to;

  if (action === "ASSIGN") {
    t.assigneeId = p.assigneeId;
    t.assigneeName = p.assigneeName || "";
    if (!t.dueAt) t.dueAt = now + (WF.TYPE_META[t.type].slaHours || 24) * 3600000;
  }
  if (action === "RETURN") {
    t.assigneeId = null;
    t.assigneeName = "";
  }

  let stage = "NONE";
  if (action === "REPLY") stage = "AFTER";
  if (action === "CREATE") stage = "BEFORE";

  t.logs.push({
    id: "lg-" + now,
    action: action,
    label: def.label,
    by: profile.name,
    byRole: profile.role,
    at: now,
    note: p.note || "",
    stage: stage,
    photos: photos,
  });

  // 流转后给相关角色发提醒（本地模拟，不涉及推送通道）
  const notifyRoles = {
    PENDING: ["PROPERTY", "COMMUNITY"],
    ASSIGNED: ["PROPERTY"],
    PROCESSING: ["COMMUNITY"],
    CONFIRMING: ["STAFF", "COMMUNITY", "LEADER"],
    DONE: ["COMMUNITY", "LEADER"],
    ARCHIVED: [],
  };
  const roles = notifyRoles[t.status] || [];
  if (roles.length) {
    pushNotification(s, {
      id: "nt-" + now + "-" + Math.floor(Math.random() * 1000),
      ticketId: t.id,
      title: "工单" + (WF.STATUS_LABEL[t.status] || ""),
      body: t.title,
      roles: roles,
      at: now,
      readBy: [],
    });
  }

  write(s);
  return { ok: true, ticket: t };
}

/* ───────────── 统计 ───────────── */

function getStats() {
  const s = read();
  const now = Date.now();
  const out = { total: s.tickets.length, pending: 0, assigned: 0, processing: 0, confirming: 0, done: 0, archived: 0, overdue: 0, open: 0 };
  // 状态常量是 PENDING 这类大写，输出字段是小写，必须显式映射
  const KEY = {
    PENDING: "pending",
    ASSIGNED: "assigned",
    PROCESSING: "processing",
    CONFIRMING: "confirming",
    DONE: "done",
    ARCHIVED: "archived",
  };
  for (let i = 0; i < s.tickets.length; i++) {
    const t = s.tickets[i];
    const k = KEY[t.status];
    if (k) out[k] += 1;
    if (t.status !== "DONE" && t.status !== "ARCHIVED") {
      out.open += 1;
      if (t.dueAt && t.dueAt < now) out.overdue += 1;
    }
  }
  out.closed = out.done + out.archived;
  out.closeRate = out.total ? Math.round((out.closed / out.total) * 100) : 0;
  return out;
}

function todoFor() {
  const profile = getProfile();
  const now = Date.now();
  return read()
    .tickets.filter(function (t) {
      return isMineToHandle(t, profile);
    })
    .sort(function (a, b) {
      return b.createdAt - a.createdAt;
    })
    .map(function (t) {
      return decorate(t, profile, now);
    });
}

/* ───────────── 消息 ───────────── */

function listNotifications() {
  const profile = getProfile();
  const s = read();
  return s.notifications
    .filter(function (n) {
      return n.roles.indexOf(profile.role) >= 0;
    })
    .map(function (n) {
      return Object.assign({}, n, {
        timeText: F.fromNow(n.at),
        read: (n.readBy || []).indexOf(profile.id) >= 0,
      });
    });
}

function unreadCount() {
  return listNotifications().filter(function (n) {
    return !n.read;
  }).length;
}

function markAllRead() {
  const profile = getProfile();
  const s = read();
  for (let i = 0; i < s.notifications.length; i++) {
    const n = s.notifications[i];
    if (n.roles.indexOf(profile.role) >= 0) {
      if (!n.readBy) n.readBy = [];
      if (n.readBy.indexOf(profile.id) < 0) n.readBy.push(profile.id);
    }
  }
  write(s);
}

/* ───────────── 照片 ───────────── */

/**
 * 把 chooseMedia 的临时文件转存到用户目录。
 * 不转存的话，小程序重启后临时路径失效，整改照片就全成了裂图。
 */
function savePhoto(tempPath) {
  try {
    const fs = wx.getFileSystemManager();
    const dir = wx.env.USER_DATA_PATH + "/photos";
    try {
      fs.accessSync(dir);
    } catch (e) {
      fs.mkdirSync(dir, true);
    }
    const m = String(tempPath).match(/\.([a-zA-Z0-9]+)$/);
    const ext = m ? m[1] : "jpg";
    const target = dir + "/" + Date.now() + "-" + Math.floor(Math.random() * 9000) + "." + ext;
    fs.saveFileSync(tempPath, target);
    return target;
  } catch (e) {
    return tempPath;
  }
}

module.exports = {
  levelOf,
  reset,
  listProfiles,
  getProfile,
  setProfile,
  listZones,
  zoneAvg,
  listTickets,
  getTicketView,
  availableActions,
  createTicket,
  transit,
  getStats,
  todoFor,
  listNotifications,
  unreadCount,
  markAllRead,
  savePhoto,
};
