const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
// 阶段三验收：后台路由可达性 + 权限 + 停用片区行为
import { readFileSync } from "node:fs";
import { SignJWT } from "jose";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    })
);

const secret = new TextEncoder().encode(
  env.SESSION_SECRET || "dev-secret-change-me-in-production"
);

async function cookie(u) {
  const t = await new SignJWT({ uid: u.id, role: u.role, name: u.name })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);
  return `cm_session=${t}`;
}

async function get(url, ck) {
  const res = await fetch(`${BASE}${url}`, {
    headers: ck ? { cookie: ck } : {},
    redirect: "manual",
  });
  const text = res.status === 200 ? await res.text() : "";
  return { status: res.status, location: res.headers.get("location"), text };
}

const community = await prisma.user.findFirst({
  where: { role: "COMMUNITY", active: true },
  orderBy: { createdAt: "asc" },
});
const leader = await prisma.user.findFirst({
  where: { role: "LEADER", active: true },
  orderBy: { createdAt: "asc" },
});
const staff = await prisma.user.findFirst({
  where: { role: "STAFF", active: true },
  orderBy: { createdAt: "asc" },
});

const ckC = await cookie(community);
const ckL = await cookie(leader);
const ckS = await cookie(staff);

const template = await prisma.inspectTemplate.findFirst({ orderBy: { version: "desc" } });

let pass = 0;
let failCount = 0;
function check(name, cond, extra = "") {
  if (cond) {
    pass++;
    console.log(`  ✓ ${name} ${extra}`);
  } else {
    failCount++;
    console.log(`  ✗ ${name} ${extra}`);
  }
}

console.log("\n[1] 后台路由可达性（社区处 / 领导）");
const adminRoutes = [
  "/admin",
  "/admin/users",
  "/admin/depts",
  "/admin/zones",
  "/admin/templates",
  "/admin/standards",
  `/admin/templates/${template.id}`,
];
for (const r of adminRoutes) {
  const a = await get(r, ckC);
  const b = await get(r, ckL);
  check(`${r}`, a.status === 200 && b.status === 200, `社区处 ${a.status} / 领导 ${b.status}`);
}

console.log("\n[2] 后台权限：师生不得进入");
for (const r of ["/admin", "/admin/users", "/admin/zones", "/admin/standards"]) {
  const a = await get(r, ckS);
  check(`师生 ${r} 应被拦截`, a.status === 307 && a.location?.includes("denied=1"), `状态 ${a.status} → ${a.location ?? ""}`);
}

console.log("\n[3] 未登录一律跳登录页");
const anon = await get("/admin/users", "");
check("匿名 /admin/users", anon.status === 307, `状态 ${anon.status}`);

console.log("\n[4] 页面内容抽查");
const users = await get("/admin/users", ckC);
check("用户页含「新增用户」", users.text.includes("新增用户"));
check("用户页含角色名", users.text.includes("物业人员") || users.text.includes("社区处"));
const zones = await get("/admin/zones", ckC);
check("空间页含楼宇与片区两栏", zones.text.includes("楼宇") && zones.text.includes("片区名称"));
const detail = await get(`/admin/templates/${template.id}`, ckC);
check("模板详情含检查项表头", detail.text.includes("检查项") && detail.text.includes("权重"));
const std = await get("/admin/standards", ckC);
check("公示页含版块列", std.text.includes("零星维修"));

console.log("\n[5] 停用片区：不进出下拉、仍在四色图");
const zone = await prisma.zone.findFirst({
  where: { active: true },
  include: { building: true },
});
const countOpt = (html, zid) => (html.match(new RegExp(`value="${zid}"`, "g")) ?? []).length;

const beforeInsp = await get("/inspection", ckC);
const beforeCount = countOpt(beforeInsp.text.replace(/<!-- -->/g, ""), zone.id);

await prisma.zone.update({ where: { id: zone.id }, data: { active: false } });
const insp = await get("/inspection", ckC);
const inspText = insp.text.replace(/<!-- -->/g, "");
const afterCount = countOpt(inspText, zone.id);
check(
  "停用后「开始检查」下拉移除该片区",
  beforeCount === 2 && afterCount === 1,
  `启用时出现 ${beforeCount} 次（开始检查 + 筛选器），停用后 ${afterCount} 次（仅筛选器）`
);
const map = await get("/zone-map", ckC);
check("四色图仍渲染该片区", map.text.includes(zone.name));
check("四色图标记已停用", map.text.includes("已停用"));
const hist = await prisma.inspect.findFirst({ where: { zoneId: zone.id } });
if (hist) {
  const h = await get(`/inspection/${hist.id}`, ckC);
  check("历史检查详情不受影响", h.status === 200, `状态 ${h.status}`);
}
await prisma.zone.update({ where: { id: zone.id }, data: { active: true } });

console.log("\n[6] 数据完整性：后台增删改的护栏口径");
const deptWithUsers = await prisma.dept.findFirst({
  where: { active: true },
  include: { _count: { select: { users: true } } },
  orderBy: { name: "asc" },
});
check(
  "存在带人员的启用部门（停用应被拦截）",
  !!deptWithUsers && deptWithUsers._count.users > 0,
  deptWithUsers ? `${deptWithUsers.name} 有 ${deptWithUsers._count.users} 人` : "无"
);

const usedTemplate = await prisma.inspectTemplate.findFirst({
  where: { inspections: { some: {} } },
  include: { _count: { select: { inspections: true } } },
});
check(
  "已被使用的模板存在（删除应被拦截）",
  !!usedTemplate,
  usedTemplate ? `${usedTemplate.name} 已用 ${usedTemplate._count.inspections} 次` : "无"
);

const scoredItem = await prisma.inspectItem.findFirst({
  where: { scores: { some: {} } },
  include: { _count: { select: { scores: true } } },
});
check(
  "已被打分的检查项存在（删除应被拦截）",
  !!scoredItem,
  scoredItem ? `${scoredItem.name} 被打分 ${scoredItem._count.scores} 次` : "无"
);

console.log(`\n结果：${pass} 通过 / ${failCount} 失败`);
await prisma.$disconnect();
process.exit(failCount > 0 ? 1 : 0);
