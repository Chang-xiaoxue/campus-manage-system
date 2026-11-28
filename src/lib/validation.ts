/**
 * 表单取值与校验的小工具（纯函数，服务端 action 专用）
 * 原则：所有来自 FormData 的东西都不可信，一律先收敛类型再落库。
 */

/** 必填文本：去空白 + 截断超长（防止有人塞 1MB 内容） */
export function text(v: FormDataEntryValue | null | undefined, max = 200): string {
  return String(v ?? "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);
}

/** 选填文本：空串归一成 null，避免库里出现 "" */
export function optText(
  v: FormDataEntryValue | null | undefined,
  max = 200
): string | null {
  const s = text(v, max);
  return s ? s : null;
}

/** 多行文本（保留换行，只是把 \r\n 归一） */
export function longText(
  v: FormDataEntryValue | null | undefined,
  max = 4000
): string {
  return text(v, max);
}

/** 整数：越界收敛到区间内 */
export function int(
  v: FormDataEntryValue | null | undefined,
  def = 0,
  min = Number.MIN_SAFE_INTEGER,
  max = Number.MAX_SAFE_INTEGER
): number {
  const n = Number(String(v ?? "").trim());
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

/** 小数：用于权重与满分 */
export function num(
  v: FormDataEntryValue | null | undefined,
  def = 0,
  min = 0,
  max = 1000
): number {
  const n = Number(String(v ?? "").trim());
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, Math.round(n * 100) / 100));
}

/** 枚举值收敛：不在白名单内返回 null，由调用方决定报错还是用默认值 */
export function inList<T extends string>(
  v: FormDataEntryValue | null | undefined,
  list: readonly T[]
): T | null {
  const s = String(v ?? "").trim();
  return (list as readonly string[]).includes(s) ? (s as T) : null;
}

/** 布尔勾选框 */
export function checkbox(v: FormDataEntryValue | null | undefined): boolean {
  const s = String(v ?? "").trim();
  return s === "on" || s === "1" || s === "true";
}

/** 日期（yyyy-mm-dd）→ Date；非法返回 null */
export function dateOnly(v: FormDataEntryValue | null | undefined): Date | null {
  const s = String(v ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** 主键：cuid 只允许字母数字，长度上限兜底 */
export function id(v: FormDataEntryValue | null | undefined): string {
  const s = String(v ?? "").trim();
  return /^[A-Za-z0-9_-]{6,40}$/.test(s) ? s : "";
}

export function isPhone(v: string): boolean {
  return /^1[3-9]\d{9}$/.test(v);
}

export function isCode(v: string): boolean {
  return /^[A-Za-z0-9-]{2,16}$/.test(v);
}
