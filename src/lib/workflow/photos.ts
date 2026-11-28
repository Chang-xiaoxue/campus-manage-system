/**
 * 附件（图片）工具 —— 纯函数，无依赖，客户端与服务端都能引用
 *
 * 只认本系统上传接口产出的地址：/uploads/YYYYMM/<uuid>.<ext>
 * 这样"前端塞一个外链图片"骗不过留痕校验。
 */

const UPLOAD_URL =
  /^\/uploads\/\d{6}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp|gif)$/;

export const MAX_PHOTOS = 6;
export const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

export function isUploadUrl(v: unknown): v is string {
  return typeof v === "string" && UPLOAD_URL.test(v);
}

/** 清洗图片地址数组：只留合法内部地址、去重、限量 */
export function sanitizePhotos(list: unknown, max = MAX_PHOTOS): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (!isUploadUrl(item) || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * 解析库里存的 photos 字段（JSON 字符串）
 * 老数据可能是空、非法 JSON 或外链，一律当作没有图片处理
 */
export function parsePhotos(raw: string | null | undefined, max = MAX_PHOTOS): string[] {
  if (!raw) return [];
  try {
    return sanitizePhotos(JSON.parse(raw), max);
  } catch {
    return [];
  }
}

/** 序列化：没有图片时返回 null，避免库里出现 "[]" */
export function serializePhotos(list: unknown): string | null {
  const urls = sanitizePhotos(list);
  return urls.length > 0 ? JSON.stringify(urls) : null;
}

/** 从 FormData 里取图片字段（前端隐藏域写入的 JSON） */
export function readPhotosField(value: FormDataEntryValue | null): string[] {
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    return sanitizePhotos(JSON.parse(value));
  } catch {
    return [];
  }
}
