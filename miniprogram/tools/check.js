#!/usr/bin/env node
/**
 * 小程序工程自检
 * 微信开发者工具的编译校验在本地跑不起来，这里把能在静态层面发现的
 * 结构性问题先拦一遍：配置引用、文件完整性、WXML 标签闭合、require 路径。
 *
 * 用法：node tools/check.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const errors = [];
const warns = [];

function read(p) {
  return fs.readFileSync(p, "utf8");
}

function exists(p) {
  return fs.existsSync(p);
}

/* 1. app.json */
const appJsonPath = path.join(ROOT, "app.json");
if (!exists(appJsonPath)) {
  console.error("缺少 app.json");
  process.exit(1);
}
let app;
try {
  app = JSON.parse(read(appJsonPath));
} catch (e) {
  console.error("app.json 不是合法 JSON：" + e.message);
  process.exit(1);
}

if (!app.pages || !app.pages.length) errors.push("app.json 的 pages 为空");
if (app.lazyCodeLoading !== "requiredComponents") {
  errors.push("app.json 缺少 lazyCodeLoading: requiredComponents");
}

/* 2. 页面文件 */
const pages = app.pages || [];
for (const p of pages) {
  const base = path.join(ROOT, p);
  if (!exists(base + ".js")) errors.push("缺少 " + p + ".js");
  if (!exists(base + ".wxml")) errors.push("缺少 " + p + ".wxml");
  if (!exists(base + ".json")) warns.push("缺少 " + p + ".json（将使用全局配置）");
  if (exists(base + ".json")) {
    try {
      JSON.parse(read(base + ".json"));
    } catch (e) {
      errors.push(p + ".json 解析失败：" + e.message);
    }
  }
}

/* 3. tabBar */
const tab = app.tabBar;
if (tab) {
  if (tab.list.length > 5) errors.push("tabBar 超过 5 项");
  const seen = {};
  for (const it of tab.list) {
    if (pages.indexOf(it.pagePath) < 0) {
      errors.push("tabBar 的 " + it.pagePath + " 未在 pages 中声明");
    }
    if (seen[it.pagePath]) errors.push("tabBar 重复项：" + it.pagePath);
    seen[it.pagePath] = true;
    for (const key of ["iconPath", "selectedIconPath"]) {
      if (it[key] && !exists(path.join(ROOT, it[key]))) {
        errors.push("tabBar 图标不存在：" + it[key]);
      }
    }
  }
}

/* 4. 未使用的页面文件（漏声明） */
function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}
const pageDir = path.join(ROOT, "pages");
if (exists(pageDir)) {
  for (const f of walk(pageDir, [])) {
    if (!f.endsWith(".wxml")) continue;
    const rel = path.relative(ROOT, f).replace(/\\/g, "/").replace(/\.wxml$/, "");
    if (pages.indexOf(rel) < 0) warns.push("页面未在 app.json 注册：" + rel);
  }
}

/* 5. WXML 标签闭合（忽略自闭合与注释） */
const VOID = { image: 1, input: 1, icon: 1, progress: 1, switch: 1, slider: 1, checkbox: 1, radio: 1, textarea: 1 };
function checkWxml(file) {
  const src = read(file).replace(/<!--[\s\S]*?-->/g, "");
  const re = /<\/?([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  const stack = [];
  let m;
  while ((m = re.exec(src))) {
    const whole = m[0];
    const tag = m[1];
    const selfClose = m[3] === "/";
    if (whole.startsWith("</")) {
      const top = stack.pop();
      if (top !== tag) {
        errors.push(
          path.relative(ROOT, file) + "：标签闭合不匹配，期望 </" + (top || "?") + ">，实际 </" + tag + ">"
        );
        return;
      }
    } else if (!selfClose && !VOID[tag]) {
      stack.push(tag);
    }
  }
  if (stack.length) {
    errors.push(path.relative(ROOT, file) + "：以下标签未闭合 " + stack.join(", "));
  }
}
for (const p of pages) {
  const f = path.join(ROOT, p + ".wxml");
  if (exists(f)) checkWxml(f);
}

/* 6. WXML 里用到了但 JS 没定义的方法（粗筛） */
for (const p of pages) {
  const wxml = path.join(ROOT, p + ".wxml");
  const js = path.join(ROOT, p + ".js");
  if (!exists(wxml) || !exists(js)) continue;
  const src = read(wxml);
  const handlers = new Set();
  const hre = /\b(?:bind|catch|capture-bind|capture-catch)[:]?([a-zA-Z]+)="([^"{}]+)"/g;
  let m;
  while ((m = hre.exec(src))) handlers.add(m[2]);
  const jsSrc = read(js);
  for (const h of handlers) {
    const re = new RegExp("\\b" + h + "\\s*\\(");
    if (!re.test(jsSrc)) {
      errors.push(path.relative(ROOT, wxml) + "：绑定了未定义的方法 " + h);
    }
  }
}

/* 7. require 路径 */
function checkRequires(file) {
  const src = read(file);
  const re = /require\(\s*["']([^"']+)["']\s*\)/g;
  let m;
  while ((m = re.exec(src))) {
    const spec = m[1];
    if (!spec.startsWith(".")) continue;
    let target = path.resolve(path.dirname(file), spec);
    if (!exists(target) && !exists(target + ".js")) {
      errors.push(path.relative(ROOT, file) + "：require 目标不存在 " + spec);
    }
  }
}
for (const f of walk(path.join(ROOT, "utils"), [])) {
  if (f.endsWith(".js")) checkRequires(f);
}
for (const p of pages) {
  const f = path.join(ROOT, p + ".js");
  if (exists(f)) checkRequires(f);
}
if (exists(path.join(ROOT, "app.js"))) checkRequires(path.join(ROOT, "app.js"));

/* 8. 图片引用 */
for (const p of pages) {
  const wxml = path.join(ROOT, p + ".wxml");
  if (!exists(wxml)) continue;
  const src = read(wxml);
  const re = /["'](\/images\/[^"'{}]+)["']/g;
  let m;
  while ((m = re.exec(src))) {
    if (!exists(path.join(ROOT, m[1].replace(/^\//, "")))) {
      errors.push(path.relative(ROOT, wxml) + "：图片不存在 " + m[1]);
    }
  }
}

/* 9. WXML 禁用语法 */
for (const p of pages) {
  const f = path.join(ROOT, p + ".wxml");
  if (!exists(f)) continue;
  const src = read(f);
  if (/\{\{[^}]*\?\./.test(src)) errors.push(path.relative(ROOT, f) + "：使用了可选链 ?.（WXML 不支持）");
  if (/\{\{[^}]*\?\?/.test(src)) errors.push(path.relative(ROOT, f) + "：使用了 ??（WXML 不支持）");
}

/* 输出 */
const total = pages.length;
if (warns.length) {
  console.log("\n提示：");
  warns.forEach((w) => console.log("  · " + w));
}
if (errors.length) {
  console.log("\n发现问题 " + errors.length + " 项：");
  errors.forEach((e) => console.log("  ✗ " + e));
  process.exit(1);
}
console.log("\n自检通过：" + total + " 个页面，配置与结构无异常。");
