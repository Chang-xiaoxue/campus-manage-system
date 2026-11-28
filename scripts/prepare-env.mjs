/**
 * 克隆后的一次性环境准备：没有 .env 就从 .env.example 复制一份。
 *
 * 为什么不用 npm 的 pre 钩子 + cp：
 * `cp` / `copy` 在 Windows 与 Unix 上不是同一条命令，而 npm 脚本要跨平台。
 * 用 Node 写二十行，零依赖，也不用教用户区分系统。
 *
 * 已存在 .env 时不做任何事——绝不覆盖别人手改过的配置（尤其是换过的 SESSION_SECRET）。
 */
import { existsSync, copyFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = resolve(root, ".env");
const example = resolve(root, ".env.example");

if (existsSync(env)) {
  console.log("· .env 已存在，跳过");
} else if (!existsSync(example)) {
  console.error("✗ 找不到 .env.example，请检查仓库是否完整");
  process.exit(1);
} else {
  copyFileSync(example, env);
  console.log("✓ 已根据 .env.example 创建 .env");
  console.log("  开发环境可直接用；上线前务必替换 SESSION_SECRET 与 DATABASE_URL");
}
