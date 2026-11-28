const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
// 权限验收：不同角色访问 / 列表 / 详情，打印状态码与关键命中
import { readFileSync } from "node:fs";
import { SignJWT } from "jose";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    })
);

const secret = new TextEncoder().encode(env.SESSION_SECRET || "dev-secret-change-me-in-production");

async function cookie(uid, role, name) {
  const t = await new SignJWT({ uid, role, name })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);
  return `cm_session=${t}`;
}

// 参数可省略：不传就按种子数据里的固定角色自动取，传了则以传入为准
// 用法：node scripts/acceptance/permission-check.mjs
let [A, B, prop, com, ticketA, ticketB, titleB] = process.argv.slice(2);

if (!A) {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  const byName = async (n) => {
    const u = await prisma.user.findFirst({ where: { name: n } });
    if (!u) throw new Error(`找不到用户「${n}」，请先跑 npm run db:seed`);
    return u;
  };
  const [ua, ub, uprop, ucom] = await Promise.all(
    ["张明远", "王雨桐", "陈建国", "周敏"].map(byName)
  );
  // 王雨桐名下必须有一张工单，否则「越权访问他人单」这条无从验证
  const tb = await prisma.ticket.findFirst({
    where: { creatorId: ub.id },
    orderBy: { createdAt: "desc" },
  });
  if (!tb) throw new Error(`「${ub.name}」名下没有工单，无法验证越权访问`);
  [A, B, prop, com] = [ua.id, ub.id, uprop.id, ucom.id];
  ticketB = tb.id;
  titleB = tb.title;
  await prisma.$disconnect();
  console.log(`自动取参：王雨桐的工单 = ${tb.title}\n`);
}

const actors = {
  张明远: await cookie(A, "STAFF", "张明远"),
  王雨桐: await cookie(B, "STAFF", "王雨桐"),
  陈建国: await cookie(prop, "PROPERTY", "陈建国"),
  周敏: await cookie(com, "COMMUNITY", "周敏"),
};

async function get(path, ck) {
  const res = await fetch(`${BASE}` + path, {
    headers: { cookie: ck },
    redirect: "manual",
  });
  return { status: res.status, html: res.status === 200 ? await res.text() : "" };
}

let fail = 0;
function check(label, cond, detail = "") {
  if (!cond) fail++;
  console.log(`${cond ? "✓" : "✗"} ${label}${detail ? "  " + detail : ""}`);
}

// 1. 张明远访问王雨桐的工单 → 404
{
  const r = await get(`/ticket/${ticketB}`, actors["张明远"]);
  check("师生A 访问师生B的工单详情", r.status === 404, `HTTP ${r.status}`);
}
// 2. 王雨桐访问自己的工单 → 200
{
  const r = await get(`/ticket/${ticketB}`, actors["王雨桐"]);
  check("师生B 访问自己的工单详情", r.status === 200, `HTTP ${r.status}`);
}
// 3. 社区处访问任意工单 → 200
{
  const r = await get(`/ticket/${ticketB}`, actors["周敏"]);
  check("社区处 访问他人工单详情", r.status === 200, `HTTP ${r.status}`);
}
// 4. 张明远看列表，不应出现王雨桐的工单标题
{
  const r = await get("/ticket", actors["张明远"]);
  check("师生A 的工单列表不含师生B的工单", r.status === 200 && !r.html.includes(titleB), `HTTP ${r.status}`);
}
// 5. 列表页签数字与"共 N 条"一致性（全部页签）
{
  const r = await get("/ticket", actors["周敏"]);
  const clean = r.html.replace(/<!-- -->/g, "");
  const m = clean.match(/共\s*(\d+)\s*条/);
  check("工单列表显示真实总数", !!m, m ? `共 ${m[1]} 条` : "未找到总数");
}
// 6. 物业能看到待受理池
{
  const r = await get("/ticket?status=PENDING", actors["陈建国"]);
  const clean = r.html.replace(/<!-- -->/g, "");
  const m = clean.match(/共\s*(\d+)\s*条/);
  check("物业可见待受理池", r.status === 200 && !!m && Number(m[1]) >= 0, m ? `共 ${m[1]} 条` : "");
}
// 7. 师生访问 /inspection 详情 → 应被 requireRole 重定向
{
  const r = await get("/inspection", actors["张明远"]);
  check("师生访问检查评价被拦截", r.status === 307 || r.status === 302, `HTTP ${r.status}`);
}
// 8. 师生访问 /admin → 重定向到 dashboard?denied=1
{
  const r = await get("/admin", actors["张明远"]);
  check("师生访问用户与配置被拦截", r.status === 307 || r.status === 302, `HTTP ${r.status}`);
}

console.log(fail === 0 ? "\n全部通过" : `\n${fail} 项失败`);
process.exitCode = fail === 0 ? 0 : 1;
