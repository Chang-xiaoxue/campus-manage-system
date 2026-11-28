import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "cm_session";

/** 免登录路径：登录页、大屏（演示时投屏用，不要求登录） */
const PUBLIC_PREFIXES = ["/login", "/screen"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return toLogin(req);

  try {
    const key = new TextEncoder().encode(
      process.env.SESSION_SECRET || "dev-secret-change-me-in-production"
    );
    await jwtVerify(token, key);
    return NextResponse.next();
  } catch {
    return toLogin(req);
  }
}

function toLogin(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", req.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    /*
     * 只拦截页面路由，跳过静态资源、图片、上传文件与 API
     *
     * 注意：`uploads` 与 `api` 是刻意排除的。
     * - `api/*` 各路由自己校验会话（如 /api/upload、/api/export 内部调 getCurrentUser）
     * - `uploads/*` 目前靠"UUID 文件名不可猜 + 无目录索引"防护，属于演示环境的取舍：
     *   现场照片含个人信息，生产环境必须改成鉴权后的签名访问（见 docs/03 第二节）。
     */
    "/((?!api|_next/static|_next/image|favicon.ico|uploads|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
