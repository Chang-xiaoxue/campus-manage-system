/**
 * 格式化工具
 * 小程序的 WXML 不能调用函数，所有展示文案都在页面 JS 里算好。
 */

function pad2(n) {
  return n < 10 ? "0" + n : "" + n;
}

/** 11-29 14:20 */
function fmtTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

/** 2026-11-29 */
function fmtDate(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

/** 刚刚 / 8 分钟前 / 3 小时前 / 2 天前 */
function fromNow(ts, now) {
  if (!ts) return "";
  const base = now || Date.now();
  const diff = base - ts;
  if (diff < 60 * 1000) return "刚刚";
  if (diff < 60 * 60 * 1000) return Math.floor(diff / 60000) + " 分钟前";
  if (diff < 24 * 60 * 60 * 1000) return Math.floor(diff / 3600000) + " 小时前";
  const days = Math.floor(diff / 86400000);
  if (days < 30) return days + " 天前";
  return fmtDate(ts);
}

/**
 * 时限文案
 * 已完成 / 已归档不再提示超期，避免翻旧账。
 */
function dueText(dueAt, status, now) {
  if (!dueAt) return "";
  if (status === "DONE" || status === "ARCHIVED") return "已办结";
  const base = now || Date.now();
  const diff = dueAt - base;
  if (diff < 0) {
    const over = -diff;
    if (over < 3600000) return "已超期 " + Math.floor(over / 60000) + " 分钟";
    if (over < 86400000) return "已超期 " + Math.floor(over / 3600000) + " 小时";
    return "已超期 " + Math.floor(over / 86400000) + " 天";
  }
  if (diff < 3600000) return "剩余 " + Math.floor(diff / 60000) + " 分钟";
  if (diff < 86400000) return "剩余 " + Math.floor(diff / 3600000) + " 小时";
  return "剩余 " + Math.floor(diff / 86400000) + " 天";
}

/** 工单号：T20261129-0012 */
function makeCode(now, seq) {
  const d = new Date(now);
  const day = "" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
  return "T" + day + "-" + ("0000" + seq).slice(-4);
}

module.exports = { pad2, fmtTime, fmtDate, fromNow, dueText, makeCode };
