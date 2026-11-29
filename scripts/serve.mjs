#!/usr/bin/env node
/**
 * 启动入口（被 npm run start / npm run dev 调用）
 *
 * 存在的理由：`next start` 撞端口时只吐一句
 *   Error: listen EADDRINUSE: address already in use :::3000
 * 学生演示时看到这个基本只能干瞪眼。这里先探一遍端口，分三种情况说人话：
 *   1. 端口空着        → 正常启动
 *   2. 占用者就是本项目 → 直接告诉你地址，不重复启动
 *   3. 被别的程序占了   → 给出占用的 PID 与处理命令
 */

import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";

const PORT = Number(process.env.PORT) || 3000;
const isDev = process.argv[2] === "dev";
const ROOT = process.cwd();

/** 端口能不能绑上
 *  必须用 listen(port) 不带 host —— Node 默认绑 ::（IPv6 双栈），
 *  这正是 Next 的行为。若绑 "0.0.0.0" 会漏判：Windows 下 0.0.0.0 与 ::
 *  可以并存，一个进程占了 ::3000，另一次 0.0.0.0 探测照样成功。
 */
function isPortFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", () => resolve(false));
    srv.once("listening", () => srv.close(() => resolve(true)));
    srv.listen(port);
  });
}

/** 占用者是不是本项目（看页面标题） */
async function isOurs(port) {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 3000);
    const res = await fetch(`http://127.0.0.1:${port}/login`, { signal: ctl.signal });
    const html = await res.text();
    clearTimeout(timer);
    return /校园数智化管理平台/.test(html);
  } catch {
    return false;
  }
}

/** 从 netstat 里捞占用端口的 PID */
function findPid(port) {
  try {
    const out = execFileSync("netstat", ["-ano"], { encoding: "utf8", windowsHide: true });
    const hit = out
      .split(/\r?\n/)
      .filter((l) => l.includes(`:${port}`) && /LISTENING/i.test(l))
      .map((l) => l.trim().split(/\s+/).pop())
      .filter(Boolean);
    return [...new Set(hit)];
  } catch {
    return [];
  }
}

async function main() {
  // 生产模式需要先构建，否则报的错比端口冲突更难懂
  if (!isDev && !existsSync(path.join(ROOT, ".next", "BUILD_ID"))) {
    console.error("");
    console.error("  [提示] 还没有构建产物，先执行：");
    console.error("         npm run build");
    console.error("         或者直接双击 启动.cmd（它会自动构建）");
    console.error("");
    process.exit(1);
  }

  if (!(await isPortFree(PORT))) {
    if (await isOurs(PORT)) {
      console.log("");
      console.log(`  服务已经在运行了，不用再启动。`);
      console.log(`  地址： http://localhost:${PORT}`);
      console.log("");
      console.log("  这是重复双击或上次的窗口没关严导致的，属正常现象。");
      console.log("");
      process.exit(0);
    }

    const pids = findPid(PORT);
    console.error("");
    console.error(`  [错误] 端口 ${PORT} 被其他程序占用了。`);
    if (pids.length) {
      console.error(`  占用进程 PID： ${pids.join(", ")}`);
      console.error("");
      console.error("  处理办法（复制到终端执行，第二行把 PID 换成上面的数字）：");
      console.error(`      netstat -ano | findstr :${PORT}`);
      console.error(`      taskkill /PID <PID> /F`);
    } else {
      console.error(`  查不出占用者，可能是系统预留了该端口。`);
      console.error(`  换个端口最快： set PORT=3001 && npm run start`);
    }
    console.error("");
    process.exit(1);
  }

  const cli = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  if (!existsSync(cli)) {
    console.error("");
    console.error("  [错误] 找不到 Next.js，先装依赖： npm install");
    console.error("");
    process.exit(1);
  }

  const args = [cli, isDev ? "dev" : "start", "-p", String(PORT)];
  const child = spawn(process.execPath, args, { stdio: "inherit", env: process.env });
  child.on("exit", (code) => process.exit(code ?? 0));
}

main();
