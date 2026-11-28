// 孤儿图片清理
// 用法：npm run uploads:gc          （默认删除 24 小时前的孤儿文件）
//       npm run uploads:gc -- --dry  （只统计，不删除）
//
// 判定规则：数据库里任何 photos 字段都没引用的文件，且修改时间超过 24 小时，
// 视为孤儿。不做定时任务，需要时手动跑。

import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import pkg from "@prisma/client";

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

const ROOT = path.join(process.cwd(), "public", "uploads");
const DRY = process.argv.includes("--dry");
const MAX_AGE_MS = 24 * 3600 * 1000;

function collect(raw, into) {
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const u of parsed) {
        if (typeof u === "string") into.add(path.basename(u));
      }
    }
  } catch {
    /* 非法 JSON 忽略 */
  }
}

async function main() {
  const used = new Set();

  const [logs, scores, worklogs, records] = await Promise.all([
    prisma.ticketLog.findMany({ select: { photos: true } }),
    prisma.inspectScore.findMany({ select: { photos: true } }),
    prisma.workLog.findMany({ select: { photos: true } }),
    prisma.safetyRecord.findMany({ select: { photos: true } }),
  ]);

  for (const r of [...logs, ...scores, ...worklogs, ...records]) {
    collect(r.photos, used);
  }

  let folders = [];
  try {
    folders = await readdir(ROOT, { withFileTypes: true });
  } catch {
    console.log("没有 public/uploads 目录，无需清理");
    return;
  }

  const now = Date.now();
  let total = 0;
  let orphans = 0;
  let removed = 0;
  let bytes = 0;

  for (const entry of folders) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(ROOT, entry.name);
    const files = await readdir(dir);

    for (const name of files) {
      total++;
      if (used.has(name)) continue;

      const full = path.join(dir, name);
      const info = await stat(full);
      if (now - info.mtimeMs < MAX_AGE_MS) continue; // 刚上传的给个宽限期

      orphans++;
      bytes += info.size;

      if (!DRY) {
        await unlink(full);
        removed++;
      }
    }
  }

  const mb = (bytes / 1024 / 1024).toFixed(2);
  console.log(`引用中的图片：${used.size} 张`);
  console.log(`磁盘上的图片：${total} 张`);
  console.log(`孤儿文件：${orphans} 张（${mb} MB）`);
  console.log(DRY ? "试运行模式，未删除任何文件" : `已删除 ${removed} 张`);
}

main()
  .catch((e) => {
    console.error("清理失败：", e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
