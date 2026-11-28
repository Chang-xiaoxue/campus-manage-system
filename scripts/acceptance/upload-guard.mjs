const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
// 上传加固验收：伪造 MIME 的文本文件应被魔数嗅探拦下；正常 PNG 应通过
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

// 参数可省略：不传就自动取一个能上传的账号
let uploaderId = process.argv[2];
if (!uploaderId) {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  const u = await prisma.user.findFirst({
    where: { role: { in: ["COMMUNITY", "PROPERTY"] } },
  });
  if (!u) throw new Error("找不到可用账号，请先跑 npm run db:seed");
  uploaderId = u.id;
  await prisma.$disconnect();
  console.log(`自动取参：上传人=${u.name}\n`);
}

const token = await new SignJWT({ uid: uploaderId, role: "COMMUNITY", name: "上传自检" })
  .setProtectedHeader({ alg: "HS256" })
  .setIssuedAt()
  .setExpirationTime("1h")
  .sign(new TextEncoder().encode(env.SESSION_SECRET || "dev-secret-change-me-in-production"));

const cookie = `cm_session=${token}`;

async function post(files) {
  const fd = new FormData();
  for (const f of files) fd.append("files", f);
  const res = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { cookie },
    body: fd,
  });
  let json;
  try {
    json = await res.json();
  } catch {
    json = {};
  }
  return { status: res.status, json };
}

// 1. 伪造类型：文本内容 + 声称 image/png
{
  const fake = new File([Buffer.from("MZ\x90\x00 这是一个可执行文件伪装成图片")], "evil.png", {
    type: "image/png",
  });
  const r = await post([fake]);
  const ok = r.status === 400;
  console.log(`${ok ? "✓" : "✗"} 伪造 MIME 的文本文件被拦截  HTTP ${r.status}  ${r.json.error ?? ""}`);
}

// 2. 正常 PNG
{
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  );
  const r = await post([new File([png], "ok.png", { type: "image/png" })]);
  const ok = r.status === 200 && r.json.urls?.length === 1;
  console.log(`${ok ? "✓" : "✗"} 正常 PNG 上传成功  HTTP ${r.status}  ${r.json.urls?.[0] ?? ""}`);
}

// 3. 超过 6 张
{
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  );
  const many = Array.from({ length: 7 }, (_, i) =>
    new File([png], `p${i}.png`, { type: "image/png" })
  );
  const r = await post(many);
  const ok = r.status === 400;
  console.log(`${ok ? "✓" : "✗"} 超过 6 张被拦截  HTTP ${r.status}  ${r.json.error ?? ""}`);
}

// 4. 未登录
{
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  );
  const fd = new FormData();
  fd.append("files", new File([png], "x.png", { type: "image/png" }));
  const res = await fetch(`${BASE}/api/upload`, { method: "POST", body: fd });
  console.log(`${res.status === 401 ? "✓" : "✗"} 未登录上传被拒  HTTP ${res.status}`);
}
