# 校园数智化管理平台（演示原型）

面向高校后勤与社区管理的多角色闭环平台：**检查打分 → 四色分片图 → 整改工单 → 处置回复 → 发起人评价 → 闭环归档**。

- 形态：Web 应用（Next.js 全栈），可直接投屏或手机访问
- 定位：能演示、能跑通，**架构对标生产**；运维与第三方集成为简化版（见 `docs/03`）

---

## 一、快速开始

### Windows 最省事：双击 `启动.cmd`

脚本会自己找 Node（依次尝试 `D:\Desktop\nodejs`、系统 PATH、WorkBuddy 便携版），缺依赖就装、缺 `.env` 就建、缺构建就编译，最后等页面真能访问了再打开浏览器。

- **直接双击** → 演示模式（生产构建，页面秒开，占内存少）
- **`启动.cmd dev`** → 开发模式（改代码自动重编译，首次打开每个页面要等编译）

### 命令行方式

> 前置条件：Node.js **20 或以上**（`node -v` 自查），npm 随 Node 一起安装。

```bash
git clone git@github.com:Chang-xiaoxue/campus-manage-system.git
cd campus-manage-system

npm install        # 首次
npm run setup      # 自动创建 .env + 生成 Prisma 客户端 + 建表 + 灌演示数据
npm run dev        # 开发模式，http://localhost:3000
```

启动后应看到登录页，四个角色可直接点进去（密码统一 `123456`，演示模式不校验）。

**演示 / 答辩建议用生产构建**，比开发模式快一个量级：

| | 首次打开 | 之后每次 | 内存 |
|---|---|---|---|
| `npm run dev` | 每个页面 30-60 秒（现编译） | 0.5-1 秒 | 高 |
| `npm run build` + `npm run start` | 构建一次性 1-2 分钟 | **0.05 秒** | 低 |

> 8GB 内存的机器上，开发模式首次编译大页面可能触发 `RangeError: Array buffer allocation failed`（内存不足）。演示请用生产模式，或先关掉占内存的程序。

`setup` 是幂等的：`.env` 已存在不会覆盖，表结构按 schema 对齐，种子数据会**先清空再重建**——所以别在有真实数据的库上跑。

**生产部署**只需换三处：`DATABASE_URL` 改 PostgreSQL、`schema.prisma` 的 `provider` 改 `postgresql`、`SESSION_SECRET` 换成随机长串（命令见 `.env.example` 注释）。

> 依赖以 `package-lock.json` 为准（npm）。`.npmrc` 里保留了几条 pnpm 专用配置（`node-linker=hoisted` 等），是早期在 Windows 上绕符号链接权限留下的，用 npm 装可以无视。
>
> 若 `pnpm` 报 `拒绝访问 (os error 5)`，是 Windows 上脚本执行受限，改用 `npm run` 即可；命令也可直接写成 `node node_modules/next/dist/bin/next dev`。

### 小程序端（移动形态）

移动端在同一仓库的 `miniprogram/`，独立工程，不与 Web 端共用运行时。业务模型同源：同一套状态机、同一套角色权限、同一套四类业务字段。详见 [`miniprogram/README.md`](miniprogram/README.md)。

它是「现场作业」的形态——师生随手报、物业到场处置拍照、发起人确认，正适合手机。

---

## 二、演示账号

密码统一 `123456`。登录页支持**四个角色一键进入**（演示模式，不校验密码）。

| 角色 | 姓名 | 手机号 | 能看到什么 |
|---|---|---|---|
| 领导 | 吴海峰 | 13600000001 | 大屏、全局数据、代为确认 |
| 社区处 / 后勤 | 周敏 | 13700000001 | 派单转办、检查打分、督办、配置 |
| 社区处 / 后勤 | 孙涛 | 13700000002 | 同上（社区服务中心） |
| 物业 | 陈建国 | 13900000001 | 接单处置、回复结果 |
| 物业 | 刘伟 | 13900000002 | 同上（保洁） |
| 物业 | 赵磊 | 13900000003 | 同上（维修） |
| 师生 | 张明远 | 13800000001 | 报修、投诉、评价 |
| 师生 | 王雨桐 | 13800000003 | 同上 |

---

## 三、建议演示动线（约 5 分钟）

**第一段：闭环主线**

1. 以 **周敏（社区处）** 登录 → 工作台看「待我处理 / 超时未闭环 / 满意度」
2. 打开 **四色分片图** → 点「3 号楼东片区」（D 级），看扣分明细、历史趋势、未闭环问题
3. 进入 **检查评价** → 选一个片区 → 开始检查 → 把「消防通道畅通」调到 0 分 → 右上总分实时掉档
4. 提交 → **自动生成整改单**，并跳转到工单详情
5. 退出，以 **陈建国（物业）** 登录 → 打开该工单 → 开始处置 → 回复处理结果（可传整改照片）
6. 退出，以 **周敏** 登录 → 评价并确认完成（打分 + 说明）
7. 回到四色分片图 → 该片区的红色虚线告警**已消除**

**第二段：四类录入入口（各演示一次即可）**

8. 以 **王雨桐（师生）** 登录 → 「维修报修」点**发起报修** → 选维修类型与室内外范围、传一张现场照片 → 提交后直接进工单详情
9. 同一账号去「投诉建议」**提交意见** → 该单进入物业待受理队列
10. 以 **陈建国** 登录 → 「安全工作」**上报隐患**（风险等级选「重大」）→ 12 小时时限自动生成
11. 「日常工作」**登记工作** → 台账与分类计数立即更新
12. 用 **张明远** 访问王雨桐的工单链接 → **404**（不是 200，也不提示"无权限"，直接当作不存在）
13. 以 **陈建国** 打开一个处置中的工单，点「回复处理结果」**不传图直接提交** → 红字拦下
14. 传一张图再提交 → 时间轴出现「整改后」徽标，若该单建单时也拍过照，顶部自动生成**前后对比块**
15. 以 **周敏** 登录 → 「用户与配置」**新增用户** → 用新手机号密码登录，验证 RBAC 生效
16. 打开 **大屏**（`/screen`）看整体态势，每分钟自动刷新

第 1 段证明**闭环看得见**；第 2 段证明**四个业务入口不是四套系统，而是同一个引擎**，且权限与留痕不是说说而已。

> 注意：师生账号现在**只能看到自己发起的工单**（这是刻意的）。要演示全局列表，请用社区处（周敏）或领导（吴海峰）登录。

---

## 四、技术栈

| 层 | 选型 |
|---|---|
| 框架 | Next.js 15（App Router）+ React 19 + TypeScript |
| 样式 | Tailwind CSS 3 + 自建 UI 组件（shadcn 风格） |
| 数据 | Prisma ORM + SQLite（开发）/ PostgreSQL（生产） |
| 校验 | 服务端集中校验（`createTicketAction` / `transit`），不依赖第三方校验库 |
| 鉴权 | jose 签发 JWT + httpOnly Cookie + 中间件路由守卫 |
| 图形 | 自绘 SVG（四色图与图表，不依赖地图库与图表库） |

---

## 五、项目结构

```
campus-manage-system/
├── prisma/
│   ├── schema.prisma          全部数据模型（覆盖 7 个业务模块）
│   └── seed.ts                演示数据：8 用户 / 6 楼宇 / 12 片区 / 24 次检查 / 43 张工单
├── src/
│   ├── app/
│   │   ├── login/             登录（含角色一键进入）
│   │   ├── (console)/         后台外壳（侧边栏 + 顶栏）
│   │   │   ├── dashboard      工作台（按角色差异化）
│   │   │   ├── zone-map       四色分片图 ★
│   │   │   ├── inspection     检查评价（列表 / 打分 / 结果）
│   │   │   ├── ticket         工单中心（列表 / 详情 / 流转 / 评价）
│   │   │   ├── repair         维修报修
│   │   │   ├── complaint      投诉建议
│   │   │   ├── safety         安全工作
│   │   │   ├── worklog        日常工作登记
│   │   │   ├── standard       维修标准公示
│   │   │   └── admin          用户与配置后台
│   │   │       ├── users      用户：新增 / 编辑 / 停用 / 重置密码
│   │   │       ├── depts      部门：承接单位与启停
│   │   │       ├── zones      楼宇与片区
│   │   │       ├── templates  检查表 + [id] 检查项
│   │   │       └── standards  公示条目
│   │   ├── api/upload         图片上传接口（本地磁盘，生产换对象存储）
│   │   └── screen             数据大屏（免登录，便于投屏）
│   ├── components/
│   │   ├── ui/                基础组件（Button / Card / Table / Dialog / PhotoUpload …）
│   │   └── biz/               业务组件（ZoneMap / Timeline / ActionPanel / TicketCreate …）
│   └── lib/
│       ├── workflow/          ★ 工单引擎（states / types / guard / engine）
│       ├── score/             评分与四色等级换算
│       ├── auth/              会话与 RBAC
│       ├── access.ts          ★ 数据级可见范围唯一真源
│       ├── validation.ts      表单取值与校验
│       ├── constants.ts       全站字典（角色 / 状态 / 类型 / 等级）
│       └── db.ts              Prisma 单例
├── scripts/
│   ├── serve.mjs              启动入口（先探端口，占用了会说人话）
│   ├── prepare-env.mjs        首次克隆时补 .env
│   ├── gc-uploads.mjs         孤儿图片清理
│   └── acceptance/            验收脚本（状态机 / 权限 / 列表导出 / 后台）
├── docs/                      设计文档与课程设计报告（.docx）
├── tools/report/              ★ 课程设计报告生成工具（Python + python-docx）
│   ├── build_report.py        正文内容（1.9 万字 / 16 表 / 16 图）
│   ├── report_lib.py          排版层：克隆模板样式、替换封面、h1/h2/para/table
│   ├── make_figs.py           画 16 张示意图 → figs/
│   ├── clean_docx.py          裁掉模板残留图片
│   ├── check_report.py        图表编号与引用自检
│   ├── cover.env.example      封面信息模板（复制成 cover.env 填自己的）
│   ├── inspect_*.py           模板排查工具（大纲 / 样式 / 封面）
│   └── README.md              改封面、改正文、重新生成都在这
├── miniprogram/               ★ 小程序端（移动形态，独立工程）
│   ├── pages/                 工作台 / 工单 / 上报 / 详情 / 消息 / 我的
│   ├── utils/                 状态机（与 lib/workflow 同源）+ 数据层 + 演示数据
│   └── tools/                 结构自检 / 流程测试 / 图标与演示图生成
└── .tmp/                      本地临时脚本（不入库）
```

> 报告工具是独立的 Python 脚本，只用于生成 `docs/` 里的 Word 文档，与系统的运行时代码
> （TypeScript）互不依赖。用法见 **`tools/report/README.md`**。

---

## 六、功能清单

| 模块 | 已实现能力 | 状态 |
|---|---|---|
| 检查评价 | 模板化打分、加权总分、四色定级、扣分自动生成整改单、历史趋势 | 完整 |
| 四色分片图 | 12 片区着色、未闭环告警、点击抽屉看明细 | 完整 |
| 工单引擎 | 6 状态 9 动作、按角色与状态校验、全过程留痕 | 完整 |
| 维修报修 | 发起报修（维修类型 / 室内外范围 / 现场照片）、派单、处置、回访 | 完整 |
| 投诉建议 | 提交意见、受理转办、回复、发起人评价 | 完整 |
| 安全工作 | 方案编制与修订、隐患上报、工作记录登记 | 完整 |
| 日常工作 | 五类事务登记、按类别统计 | 完整 |
| 用户与配置 | 六块参数化：用户、部门、楼宇、片区、检查表、公示条目，全部可增删改 | 完整 |
| 附件上传 | 现场照片上传落盘，随工单流转与工作记录留痕 | 完整 |
| 数据级权限 | 列表与详情共用一套可见性规则，越权直接 404 | 完整 |
| 影像留痕 | 建单=整改前、回复=整改后，无图不能提交，自动生成对比块 | 完整 |
| 列表能力 | 分页、关键字、多条件筛选、CSV 导出（带 BOM 与公式注入防护） | 完整 |
| 维修标准 | 零星维修与大修基金标准公示（后台可维护，前台只读） | 完整 |
| 数据大屏 | 免登录投屏、每分钟自动刷新 | 完整 |
| 消息通知 | 站内通知与待办提醒 | 待做（四期） |

四处录入入口：**发起报修**（`/repair`）、**提交意见**（`/complaint`）、**上报隐患**（`/safety`）、**登记工作**（`/worklog`）；工单处置时可再补传整改照片。

> 图片目前写入 `public/uploads/<年月>/`，生产环境把 `src/app/api/upload/route.ts` 的写盘逻辑换成对象存储（OSS / COS / S3）即可，其余代码不用动。

---

## 七、核心设计

### 1. 一套工单引擎，四种业务形态

维修报修、投诉建议、检查发现问题、安全隐患——它们不是四个系统，而是**同一个状态机的四种实例**：

```
待受理 → 已派单 → 处置中 → 待确认 → 已完成 → 已归档
              ↘ 转办 ↗        ↘ 退回 ↗
```

差异只体现在 `TYPE_CONFIG` 的一张配置表里（字段、默认时限、可发起角色）。校验逻辑集中在 `src/lib/workflow/guard.ts`，落库与留痕集中在 `engine.ts`。

验证方式：`npm run verify` —— 12 条用例，覆盖「跳步」「越权」「非责任人处置」「无照片回复」等非法流转。

### 2. 四色分片图

```
检查打分 → 片区加权总分 → 等级 → 颜色
        A 优秀 #16a34a   B 良好 #2563eb   C 一般 #f59e0b   D 差 #dc2626
```

- 片区是评价与着色的最小单位，按楼宇划分东西两片
- 有未闭环问题 → 色块加红色虚线边框与角标
- 点击片区 → 右侧抽屉展示：本次得分、扣分明细、历史三次趋势、未闭环问题
- 提交检查后，等级与颜色立即重算（同一请求内 revalidate）

### 3. 扣分必写理由，且必须拍照

检查项扣分后，说明栏与现场照片同时变为必填。这不是交互细节，而是为了让整改单有依据——**没有理由、没有影像的扣分不能转成工单**，否则闭环就退化成"打个分"。

这张照片会随整改单一起下发给物业，成为「整改前」证据；物业回复处理结果时必须上传「整改后」照片，时间轴顶部自动渲染前后对比。

### 4. 权限落在一处，不散落在页面里

列表和详情共用 `src/lib/access.ts` 的同一个 `where`：

```ts
ticketVisibleWhere(user)      // 列表拼进查询
assertTicketVisible(id, user) // 详情内部复用同一个 where 做断言
```

不写第二套 `canView()` 纯函数——两套规则必然漂移，一套不会。越权统一 `notFound()`，连"这单存在"都不告诉你。

归属校验放在状态机里（`guard.ts`）：角色对了还得是这一单的责任人。这里有个兼容技巧——`assigneeId` 是**可选**字段，`undefined` 视为"调用方没提供数据"跳过校验，`null` 视为"确实无责任人"严格判定，所以既能让客户端预判按钮、也能让服务端严格拦截。

### 5. 配置项只停用、不删除

组织、空间、检查表这些被历史数据引用的对象，一律走「停用」而不是物理删除：

| 对象 | 停用条件 | 停用后的表现 |
|---|---|---|
| 部门 | 需先清空名下人员与未闭环工单 | 不再出现在用户归属与派单下拉 |
| 楼宇 | 需先停用其下全部片区 | 不再出现在片区新增下拉 |
| 片区 | 随时可停用 | 不进出派单/检查下拉；四色图**仍显示**并置灰标「已停用」，且不计入平均分与等级分布 |
| 检查表模板 | 至少保留一套启用中的 | 不再被「开始检查」选中，历史检查照常可查 |
| 检查项 | 至少保留一项 | 已被打分的不允许删除，模板被使用后满分/权重锁定 |
| 公示条目 | 随时可下线 | 师生端不再展示，条目本身保留 |

删除按钮只在「从未被引用」时可用（且限领导角色），把"手滑删掉历史数据"这条路直接堵死。

---

## 八、二次开发指引

### 新增一种业务类型（四步，不写流程代码也不写表单）

1. `src/lib/constants.ts` —— 在 `TICKET_TYPE` 与 `TICKET_TYPE_LABEL` 增加枚举与中文名
2. `src/lib/workflow/types.ts` —— 在 `TYPE_CONFIG` 增加一条配置（字段、默认时限、可发起角色）
3. 数据库无需改动：`ticket.type` 是字符串，配置里的专属字段会自动序列化进 `ticket.meta`
4. 在任意页面放一个 `<TicketCreate type="新类型" zones={zones} />` —— 建单表单由配置生成，**不用另外写表单组件**

### 新增一个页面

在 `src/app/(console)/` 下建目录 + `page.tsx`，再到 `src/components/biz/app-shell.tsx` 的 `NAV` 数组里注册（含可见角色），侧边栏会自动按角色过滤。

### 接入真实平面图

`Zone.shapeJson` 已预留。当前四色图用等宽矩形示意，替换为 `polygon` 后改 `ZoneMap` 的坐标计算即可，数据结构不用动。

---

## 九、常用命令

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动开发服务器（改代码自动重编译，3000 端口） |
| `npm run start` | 启动生产服务器（需先 `build`，页面秒开） |
| `npm run build` | 生产构建 |
| `npm run setup` | 生成客户端 + 建表 + 灌数据（一条龙） |
| `npm run db:seed` | 重置演示数据 |
| `npm run db:studio` | Prisma Studio 可视化查库 |
| `npm run verify` | 状态机拦截逻辑自检（12 条用例） |
| `node scripts/acceptance/permission-check.mjs` | 越权访问验收（需 dev 已启动） |
| `node scripts/acceptance/phase2-check.mjs` | 分页 / 筛选 / 导出验收 |
| `node scripts/acceptance/admin-check.mjs` | 后台 CRUD 与配置停用行为验收 |
| `npm run report` | 重新生成课程设计报告（`docs/校园数智化管理平台-课程设计报告.docx`）：生成 → 裁残留图 → 查图表编号 |
| `npm run report:figs` | 重画报告里的 16 张示意图 |
| `npm run report:check` | 只跑图表编号与引用自检 |

> 后三个脚本默认连 `http://127.0.0.1:3000`，换端口时加 `BASE_URL=http://127.0.0.1:3001`。

---

## 十、常见问题

**Q：`pnpm install` 报「拒绝访问 (os error 5)」**
Windows 对符号链接与脚本执行有限制。项目已在 `.npmrc` 设置 `node-linker=hoisted` 规避；若仍失败，改用 `npm install`，脚本用 `npm run`。

**Q：`npm run db:generate` 报 `EPERM rename query_engine`**
dev server 正占用 Prisma 引擎文件。先停掉 dev 再执行。

**Q：`npm run start` 报 `EADDRINUSE: address already in use :::3000`**
3000 端口已经有人在用，通常是上一次的服务没退干净，或者双击了两次 `启动.cmd`。

新版启动入口会先探端口，分两种情况提示：

- **占用者就是本项目** → 直接告诉你「服务已经在运行了，地址 http://localhost:3000」，并以退出码 0 结束（这是最常见的情况，不是错误）
- **被别的程序占用** → 打印占用的 PID 和处理命令

手动排查：

```bash
netstat -ano | findstr :3000     # 最后一列是 PID
taskkill /PID <PID> /F           # 换成上面查到的 PID
```

> 注意：直接关掉终端窗口**不一定**会结束服务进程，尤其是用了 `npm run start` 之后；`Ctrl+C` 才是干净退出的方式。

**Q：换个端口跑**
`set PORT=3001 && npm run start`（PowerShell 用 `$env:PORT=3001; npm run start`）。启动入口会读 `PORT` 环境变量。

**Q：数据库想重置**
删掉 `prisma/dev.db`，再跑 `npm run setup`。

**Q：上传的图片存在哪**
`public/uploads/<年月>/`，随项目一起走，重置数据库不会删除图片。需要清空时直接删该目录下的年月文件夹即可（`public/uploads/.gitkeep` 保留）。

**Q：上传报「不支持的格式」**
只接受 jpg / png / webp / gif，单张不超过 5MB。校验在 `src/app/api/upload/route.ts`。

---

## 十一、原型 vs 生产

本原型刻意简化了运维与集成部分（文件存储、消息通知、备份、等保等），但保留了生产必需的骨架（RBAC、状态机校验、全过程留痕、可追溯的数据模型）。

完整差异清单与上线待办见 **`docs/03-生产化差异清单.md`**。

---

## 十二、代码仓库

代码用 Git 管理，按模块分段提交，**提交历史即开发过程记录**（共 16 次）：

```
chore: 工程脚手架与开发配置
feat(db): 数据模型与演示种子数据
feat(core): 会话、路由守卫与全站字典
feat(workflow): 一套状态机驱动四类业务 + 影像留痕
feat(access): 数据级可见范围与列表能力（筛选/分页/导出）
feat(ui): 设计系统与登录入口
feat(console): 工作台、检查评价、工单中心与四色分片图
feat(console): 报修、投诉建议、安全工作、日常工作与标准公示
feat(admin): 用户与配置后台（六块 CRUD）
chore: 孤儿上传图片清理脚本
chore(test): 验收脚本归档并接入 npm scripts
docs: 补充后台配置规则、验收命令与仓库说明
docs: 按课程设计模板撰写设计报告
chore: 保留上传目录占位文件
fix(setup): 克隆后缺 .env 导致 setup 首步失败
chore(deps): 补上 package-lock.json，锁定 233 个依赖版本
```

**不入库的东西**（见 `.gitignore`）：`node_modules/`、`.next/`、`prisma/dev.db`、`.env`、`public/uploads/*`、`.tmp/`。
数据库是 `db push + seed` 重建的产物，环境变量走 `.env.example` 复制，都不该进仓库。

托管地址：**https://github.com/Chang-xiaoxue/campus-manage-system**

```bash
git clone git@github.com:Chang-xiaoxue/campus-manage-system.git
# 或用 HTTPS：
# git clone https://github.com/Chang-xiaoxue/campus-manage-system.git
```

日常提交：

```bash
git add <file>
git commit -m "type(scope): 说明"
git push
```
