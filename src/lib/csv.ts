/**
 * CSV 生成（不依赖第三方库）
 * - 首字节加 BOM，Excel 双击打开中文不乱码
 * - 引号/逗号/换行按 RFC 4180 转义
 * - 以 = + - @ 开头的单元格前置单引号，防公式注入
 */

const NEED_QUOTE = /[",\n\r]/;
const RISKY_START = /^[=+\-@\t\r]/;

function cell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";

  let s = String(v);

  if (RISKY_START.test(s)) s = `'${s}`;
  if (NEED_QUOTE.test(s)) s = `"${s.replace(/"/g, '""')}"`;

  return s;
}

export function toCsv(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): string {
  const lines = [headers.map(cell).join(",")];
  for (const r of rows) lines.push(r.map(cell).join(","));
  return "\uFEFF" + lines.join("\r\n");
}

/** 手机号脱敏：13800000001 → 138****0001（导出文件用，页面不脱敏） */
export function maskPhone(v: string | null | undefined): string {
  if (!v) return "";
  return v.length === 11 ? `${v.slice(0, 3)}****${v.slice(7)}` : v;
}
