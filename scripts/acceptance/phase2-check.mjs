const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
// 阶段二验收：分页 / 筛选 / 导出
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

async function cookie(uid, role) {
  const t = await new SignJWT({ uid, role, name: "验收" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);
  return `cm_session=${t}`;
}

// 参数可省略：不传就自动取一个师生和一个社区处账号
let [staffId, comId] = process.argv.slice(2);
if (!staffId || !comId) {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  const s = await prisma.user.findFirst({ where: { role: "STAFF" } });
  const c = await prisma.user.findFirst({ where: { role: "COMMUNITY" } });
  if (!s || !c) throw new Error("找不到师生/社区处账号，请先跑 npm run db:seed");
  staffId = s.id;
  comId = c.id;
  await prisma.$disconnect();
  console.log(`自动取参：师生=${s.name}  社区处=${c.name}\n`);
}
const staff = await cookie(staffId, "STAFF");
const com = await cookie(comId, "COMMUNITY");

let fail = 0;
const check = (label, cond, detail = "") => {
  if (!cond) fail++;
  console.log(`${cond ? "✓" : "✗"} ${label}${detail ? "  " + detail : ""}`);
};

const clean = (h) => h.replace(/<!-- -->/g, "");

async function page(path, ck) {
  const res = await fetch(`${BASE}` + path, { headers: { cookie: ck } });
  return { status: res.status, html: clean(await res.text()) };
}

// 1. 分页：pageSize=5 时第 1 页应有 5 行，且页脚显示总页数
{
  const r = await page("/ticket?pageSize=5", com);
  const rows = (r.html.match(/<tr class="transition hover:bg-slate-50\/70">/g) ?? []).length;
  const plain = r.html.replace(/<[^>]+>/g, "");
  const foot = plain.match(/共\s*(\d+)\s*条\s*·\s*第\s*1\/(\d+)\s*页/);
  check("分页生效（第 1 页 5 行）", rows === 5, `实际 ${rows} 行`);
  check("页脚显示总数与总页数", !!foot, foot ? `共 ${foot[1]} 条 / ${foot[2]} 页` : "未匹配");
}

// 2. 第 2 页内容与第 1 页不同
{
  const p1 = await page("/ticket?pageSize=5&page=1", com);
  const p2 = await page("/ticket?pageSize=5&page=2", com);
  const id1 = p1.html.match(/href="\/ticket\/([a-z0-9]+)"/)?.[1];
  const id2 = p2.html.match(/href="\/ticket\/([a-z0-9]+)"/)?.[1];
  check("第 2 页与第 1 页内容不同", !!id1 && !!id2 && id1 !== id2, `${id1} vs ${id2}`);
}

// 3. 关键字筛选
{
  const r = await page("/ticket?q=" + encodeURIComponent("漏水"), com);
  const total = r.html.match(/共\s*(\d+)\s*条/);
  check("关键字筛选有结果", !!total && Number(total[1]) > 0, total ? `共 ${total[1]} 条` : "0");
}

// 4. 页签数字 = 列表条数（状态页签回归测试）
{
  const r = await page("/ticket?status=PENDING&pageSize=100", com);
  const tabN = r.html.match(/待受理<span class="[^"]*">(\d+)<\/span>/)?.[1];
  const total = r.html.match(/共\s*(\d+)\s*条/)?.[1];
  check("待受理页签数字 = 列表条数", !!tabN && tabN === total, `页签 ${tabN} / 列表 ${total}`);
}

// 5. 导出：正常（社区处）
{
  const res = await fetch(`${BASE}/api/export/ticket`, {
    headers: { cookie: com },
  });
  const buf = Buffer.from(await res.arrayBuffer());
  const text = buf.toString("utf8");
  const cd = res.headers.get("content-disposition") ?? "";
  check("导出返回 200", res.status === 200, `HTTP ${res.status}`);
  check(
    "CSV 带 UTF-8 BOM 与表头",
    buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf && text.includes("工单编号")
  );
  check("Content-Disposition 带中文文件名", cd.includes("attachment") && cd.includes("filename*=UTF-8''"), cd.slice(0, 60));
}

// 6. 导出权限：师生只导出自己的
{
  const api = await fetch(`${BASE}/api/export/ticket`, { headers: { cookie: staff } });
  const csv = await api.text();
  const rows = csv.trim().split("\r\n").length - 1;
  const { PrismaClient } = await import("@prisma/client");
  const p = new PrismaClient();
  const mine = await p.ticket.count({ where: { creatorId: staffId } });
  await p.$disconnect();
  check("师生导出只含自己的工单", rows === mine, `导出 ${rows} 行 / 应 ${mine} 行`);
}

// 7. 无 cookie → 401
{
  const res = await fetch(`${BASE}/api/export/ticket`);
  check("未登录导出被拒", res.status === 401, `HTTP ${res.status}`);
}

// 8. 未知类型 → 404
{
  const res = await fetch(`${BASE}/api/export/foo`, { headers: { cookie: com } });
  check("未知导出类型 404", res.status === 404, `HTTP ${res.status}`);
}

// 9. 关键字带进导出
{
  const res = await fetch(`${BASE}/api/export/ticket?status=PENDING`, {
    headers: { cookie: com },
  });
  const csv = await res.text();
  const rows = csv.trim().split("\r\n").length - 1;
  check("导出带上筛选条件", rows > 0 && rows < 43, `${rows} 行（全部 43 行）`);
}

console.log(fail === 0 ? "\n全部通过" : `\n${fail} 项失败`);
process.exitCode = fail === 0 ? 0 : 1;
