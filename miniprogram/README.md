# 校园管家 · 小程序端

校园数智化管理平台的移动端。和 `../` 下的 Web 管理后台是**同一套业务模型、两种形态**：
状态机、角色权限、四类业务的字段定义都从 Web 端移植过来，改一处就要两边一起改。

## 定位

| | Web 管理后台（`../`） | 小程序（本目录） |
|---|---|---|
| 使用者 | 社区处、领导、物业内勤 | 师生、物业外勤 |
| 主要动作 | 派单、督办、台账、配置 | 随手报、到场处置、拍照留痕、确认 |
| 数据 | SQLite（Prisma） | 本机缓存（可切云端） |

## 跑起来

- **在 WorkBuddy 里看**：打开「校园管家」应用卡，预览面板里直接操作。
- **在微信开发者工具里看**：导入本目录，`project.config.json` 已配好，AppID 用测试号即可。

改完代码后：

```bash
node tools/check.js       # 结构自检：配置引用、页面完整性、WXML 闭合、事件绑定
node tools/test-flow.js   # 业务流程测试：37 项，跑一遍完整流转
```

这两个脚本不需要装任何依赖，Node 直接跑。

## 目录

```
app.js / app.json / app.wxss     全局入口与样式
pages/home                       工作台：统计、待办、四色图、快捷上报
pages/tickets                    工单列表：待我处理 / 我上报 / 全部，类型筛选 + 搜索
pages/create                     上报：按类型动态出字段
pages/ticket-detail              详情：时限进度、前后对比、时间线、流转动作
pages/notifications              消息
pages/profile                    身份切换、统计、重置
utils/workflow.js                状态机（与 Web 端 states.ts / guard.ts 同源）
utils/store.js                   唯一的数据出入口
utils/seed.js                    演示数据
tools/gen-assets.py              重新生成图标与演示照片
```

## 数据

存在 `wx.getStorageSync('campus.state.v2')` 里，清除小程序缓存或「我的 → 清空演示数据」即可回到初始的 8 条工单。

`utils/store.js` 是唯一读写入口，页面不直接碰存储。要接云端数据库时，把这个文件里的 `read()` / `write()`
换成 `cloud.database.from('tickets')` 即可，页面代码不用动。

## 和 Web 端的一致性

| 项 | 约定 |
|---|---|
| 角色 | STAFF / PROPERTY / COMMUNITY / LEADER |
| 状态 | PENDING → ASSIGNED → PROCESSING → CONFIRMING → DONE → ARCHIVED |
| 动作 | 创建、派单、开始处置、回复、转办、退回、确认、归档、补充说明（9 个） |
| 影像留痕 | 建单照片记 `BEFORE`，回复照片记 `AFTER`；回复必须有照片 |
| 归属校验 | 处置类动作只有责任人本人能做；确认只有发起人或社区处/领导能做 |

小程序端**不提供「转办」**：转办要选部门，移动端做不干净，留在后台做。
除此之外两端动作集一致，校验函数也是同一套逻辑。

## 演示照片

`images/demo-*.png` 是脚本画的示意插画，不是真实拍摄。拍照功能在真机和开发者工具里可用；
预览环境取不到相机时，表单里有「用示例图」的入口。
