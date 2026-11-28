/**
 * Server Action 的统一返回结构
 * 客户端用 useActionState 接：{ ok } 表示成功，{ error } 表示校验/权限失败。
 * 不抛异常——抛异常在生产上会被 Next 吞成 500，用户看不到原因。
 */
export interface ActionResult {
  ok?: boolean;
  error?: string;
  /** 成功时的提示文案，缺省由客户端给默认值 */
  message?: string;
}

export const OK: ActionResult = { ok: true };

export function done(message?: string): ActionResult {
  return { ok: true, message };
}

export function fail(error: string): ActionResult {
  return { error };
}
