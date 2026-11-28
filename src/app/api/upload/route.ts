import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";

/**
 * 图片上传（本地磁盘版）
 * 生产环境替换为对象存储（OSS / COS / S3），只需改本文件后半段写盘逻辑。
 *
 * 三重把关：数量上限 → 体积上限 → 文件头魔数。
 * 不信任 file.type（可伪造），扩展名由嗅探结果决定。
 */

const MAX_FILES = 6;
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

type Sniffed = { mime: string; ext: string } | null;

/** 读前 12 字节判真实类型 */
function sniff(buf: Buffer): Sniffed {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }
  // GIF: 47 49 46 38 ("GIF8")
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return { mime: "image/gif", ext: "gif" };
  }
  // WEBP: "RIFF" .... "WEBP"
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ error: "没有收到文件" }, { status: 400 });
  }
  if (files.length > MAX_FILES) {
    return NextResponse.json(
      { error: `一次最多上传 ${MAX_FILES} 张，当前 ${files.length} 张` },
      { status: 400 }
    );
  }

  const now = new Date();
  const folder = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });

  const urls: string[] = [];

  for (const file of files) {
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: `「${file.name}」超过 5MB，请压缩后再上传` },
        { status: 400 }
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const kind = sniff(buf);
    if (!kind) {
      return NextResponse.json(
        {
          error: `「${file.name}」不是有效的图片，仅接受 jpg / png / webp / gif`,
        },
        { status: 400 }
      );
    }

    const filename = `${randomUUID()}.${kind.ext}`;
    await writeFile(path.join(dir, filename), buf);

    urls.push(`/uploads/${folder}/${filename}`);
  }

  return NextResponse.json({ urls });
}
