/**
 * 演示数据
 *
 * 首次进入时写入一次，之后所有改动都存在本地缓存里。
 * 数据刻意做成"半程"状态：有已闭环的、有待确认的、有刚上报没人管的，
 * 这样一进小程序就能看到统计、待办、超期提示都有内容。
 */

const H = 3600000;
const D = 86400000;

/** 可切换的身份，对应 Web 端四个角色 */
const PROFILES = [
  { id: "u-staff", name: "张明远", role: "STAFF", dept: "学生公寓 3 号楼", sub: "2023 级 计算机科学与技术", initials: "张" },
  { id: "u-prop", name: "王建国", role: "PROPERTY", dept: "物业维修班", sub: "水电与公共设施维修", initials: "王" },
  { id: "u-comm", name: "李慧", role: "COMMUNITY", dept: "社区处服务科", sub: "片区督办与考核", initials: "李" },
  { id: "u-lead", name: "陈立", role: "LEADER", dept: "后勤保障部", sub: "分管物业与社区服务", initials: "陈" },
];

/** 片区（楼宇），score 为最新一轮检查得分 */
const ZONES = [
  { id: "z1", name: "1 号楼", building: "学生公寓 1 号楼", score: 92, batch: "2026 年 11 月" },
  { id: "z2", name: "2 号楼", building: "学生公寓 2 号楼", score: 86, batch: "2026 年 11 月" },
  { id: "z3", name: "3 号楼", building: "学生公寓 3 号楼", score: 78, batch: "2026 年 11 月" },
  { id: "z4", name: "4 号楼", building: "学生公寓 4 号楼", score: 68, batch: "2026 年 11 月" },
  { id: "z5", name: "5 号楼", building: "学生公寓 5 号楼", score: 55, batch: "2026 年 11 月" },
  { id: "z6", name: "图书馆", building: "图书馆", score: 88, batch: "2026 年 11 月" },
];

let logSeq = 0;
function log(action, label, by, byRole, at, note, stage, photos) {
  logSeq += 1;
  return {
    id: "lg-" + logSeq,
    action: action,
    label: label,
    by: by,
    byRole: byRole,
    at: at,
    note: note || "",
    stage: stage || "NONE",
    photos: photos || [],
  };
}

function buildSeed(now) {
  logSeq = 0;

  const tickets = [
    {
      id: "T20261129-0001",
      code: "T20261129-0001",
      type: "REPAIR",
      status: "PENDING",
      title: "3 号楼 402 卫生间水管渗漏",
      desc: "洗手台下软管接口持续滴水，地面已积水，担心渗到楼下宿舍。",
      zoneId: "z3",
      zoneName: "3 号楼",
      location: "3 号楼 4 层 402 室",
      priority: "HIGH",
      fields: { repairType: "水电", indoor: "室内（物业）" },
      creatorId: "u-staff",
      creatorName: "张明远",
      assigneeId: null,
      assigneeName: "",
      createdAt: now - 2.5 * H,
      dueAt: now + 21.5 * H,
      photos: ["/images/demo-before-1.png"],
      logs: [log("CREATE", "创建", "张明远", "STAFF", now - 2.5 * H, "已影响正常使用，请尽快处理。", "BEFORE", ["/images/demo-before-1.png"])],
    },
    {
      id: "T20261129-0002",
      code: "T20261129-0002",
      type: "SAFETY",
      status: "PENDING",
      title: "5 号楼东侧消防通道堆放纸箱",
      desc: "一层东侧楼梯口堆了近十个废纸箱，宽度只剩一半，消防通道被占用。",
      zoneId: "z5",
      zoneName: "5 号楼",
      location: "5 号楼 1 层东侧楼梯口",
      priority: "URGENT",
      fields: { hazardType: "消防通道堵塞", riskLevel: "重大" },
      creatorId: "u-staff",
      creatorName: "张明远",
      assigneeId: null,
      assigneeName: "",
      createdAt: now - 40 * 60000,
      dueAt: now + 11.3 * H,
      photos: ["/images/demo-before-2.png"],
      logs: [log("CREATE", "创建", "张明远", "STAFF", now - 40 * 60000, "晚上人流量大，风险很高。", "BEFORE", ["/images/demo-before-2.png"])],
    },
    {
      id: "T20261128-0007",
      code: "T20261128-0007",
      type: "REPAIR",
      status: "ASSIGNED",
      title: "2 号楼 3 层走廊灯不亮",
      desc: "三层中间两盏吸顶灯不亮，晚上走廊很暗。",
      zoneId: "z2",
      zoneName: "2 号楼",
      location: "2 号楼 3 层走廊",
      priority: "NORMAL",
      fields: { repairType: "公共设施", indoor: "室外公共（社区处）" },
      creatorId: "u-staff",
      creatorName: "张明远",
      assigneeId: "u-prop",
      assigneeName: "王建国",
      createdAt: now - 26 * H,
      dueAt: now - 2 * H,
      photos: [],
      logs: [
        log("CREATE", "创建", "张明远", "STAFF", now - 26 * H, "", "NONE", []),
        log("ASSIGN", "派单", "李慧", "COMMUNITY", now - 24 * H, "指派给物业维修班王建国，24 小时内处理。", "NONE", []),
      ],
    },
    {
      id: "T20261128-0005",
      code: "T20261128-0005",
      type: "INSPECT_ISSUE",
      status: "ASSIGNED",
      title: "4 号楼垃圾房清运不及时",
      desc: "11 月第 4 周检查发现垃圾房外溢，地面有散落垃圾，扣 6 分。",
      zoneId: "z4",
      zoneName: "4 号楼",
      location: "4 号楼西侧垃圾房",
      priority: "HIGH",
      fields: { category: "垃圾清运", requirement: "3 日内完成清理并保持每日两次清运，整改后上传照片。" },
      creatorId: "u-comm",
      creatorName: "李慧",
      assigneeId: "u-prop",
      assigneeName: "王建国",
      createdAt: now - 50 * H,
      dueAt: now + 22 * H,
      photos: ["/images/demo-before-3.png"],
      logs: [
        log("CREATE", "创建", "李慧", "COMMUNITY", now - 50 * H, "检查评价扣分自动生成整改单。", "BEFORE", ["/images/demo-before-3.png"]),
        log("ASSIGN", "派单", "李慧", "COMMUNITY", now - 49 * H, "指派物业保洁班组。", "NONE", []),
      ],
    },
    {
      id: "T20261127-0011",
      code: "T20261127-0011",
      type: "REPAIR",
      status: "PROCESSING",
      title: "1 号楼 2 号电梯按键失灵",
      desc: "8 层下行按键按下无反应，指示灯不亮，其他楼层正常。",
      zoneId: "z1",
      zoneName: "1 号楼",
      location: "1 号楼 8 层电梯厅",
      priority: "HIGH",
      fields: { repairType: "电梯", indoor: "室内（物业）" },
      creatorId: "u-staff",
      creatorName: "张明远",
      assigneeId: "u-prop",
      assigneeName: "王建国",
      createdAt: now - 2.2 * D,
      dueAt: now + 3 * H,
      photos: [],
      logs: [
        log("CREATE", "创建", "张明远", "STAFF", now - 2.2 * D, "", "NONE", []),
        log("ASSIGN", "派单", "李慧", "COMMUNITY", now - 2.1 * D, "联系电梯维保单位一并到场。", "NONE", []),
        log("START", "开始处置", "王建国", "PROPERTY", now - 20 * H, "已到现场，判断为按键排线松动。", "NONE", []),
      ],
    },
    {
      id: "T20261127-0003",
      code: "T20261127-0003",
      type: "COMPLAINT",
      status: "CONFIRMING",
      title: "图书馆四层空调温度过低",
      desc: "自习区空调常年 20℃，靠窗座位冷得待不住，希望能调到 25℃ 左右。",
      zoneId: "z6",
      zoneName: "图书馆",
      location: "图书馆 4 层自习区",
      priority: "NORMAL",
      fields: { complaintType: "意见建议" },
      creatorId: "u-staff",
      creatorName: "张明远",
      assigneeId: "u-prop",
      assigneeName: "王建国",
      createdAt: now - 3.4 * D,
      dueAt: now + 6 * H,
      photos: [],
      logs: [
        log("CREATE", "创建", "张明远", "STAFF", now - 3.4 * D, "", "NONE", []),
        log("ASSIGN", "派单", "李慧", "COMMUNITY", now - 3.2 * D, "转物业协调空调运行参数。", "NONE", []),
        log("START", "开始处置", "王建国", "PROPERTY", now - 10 * H, "已联系楼宇设备管理员。", "NONE", []),
        log("REPLY", "回复处理结果", "王建国", "PROPERTY", now - 3 * H, "四层自习区空调已上调至 25℃，并调整了送风方向，请确认。", "AFTER", ["/images/demo-after-1.png"]),
      ],
    },
    {
      id: "T20261126-0009",
      code: "T20261126-0009",
      type: "SAFETY",
      status: "CONFIRMING",
      title: "3 号楼楼道内电动车充电",
      desc: "一层门厅有电动车拉线充电，插排挂在消防栓箱上。",
      zoneId: "z3",
      zoneName: "3 号楼",
      location: "3 号楼 1 层门厅",
      priority: "URGENT",
      fields: { hazardType: "电动车违规", riskLevel: "较大" },
      creatorId: "u-staff",
      creatorName: "张明远",
      assigneeId: "u-prop",
      assigneeName: "王建国",
      createdAt: now - 3 * D,
      dueAt: now + 1 * H,
      photos: [],
      logs: [
        log("CREATE", "创建", "张明远", "STAFF", now - 3 * D, "", "NONE", []),
        log("ASSIGN", "派单", "李慧", "COMMUNITY", now - 2.9 * D, "列为重大隐患，当日处理。", "NONE", []),
        log("START", "开始处置", "王建国", "PROPERTY", now - 2.8 * D, "已到场劝阻并拆除临时插排。", "NONE", []),
        log("REPLY", "回复处理结果", "王建国", "PROPERTY", now - 2.7 * D, "已清理充电线路，门厅张贴禁止充电提示，并联系保卫处加强巡查。", "AFTER", ["/images/demo-after-2.png"]),
      ],
    },
    {
      id: "T20261124-0014",
      code: "T20261124-0014",
      type: "REPAIR",
      status: "DONE",
      title: "2 号楼 501 水龙头漏水",
      desc: "厨房水龙头关不严，一直滴水。",
      zoneId: "z2",
      zoneName: "2 号楼",
      location: "2 号楼 5 层 501 室",
      priority: "NORMAL",
      fields: { repairType: "水电", indoor: "室内（物业）" },
      creatorId: "u-staff",
      creatorName: "张明远",
      assigneeId: "u-prop",
      assigneeName: "王建国",
      createdAt: now - 5.5 * D,
      dueAt: now - 4.5 * D,
      photos: ["/images/demo-before-4.png"],
      logs: [
        log("CREATE", "创建", "张明远", "STAFF", now - 5.5 * D, "厨房水龙头关不严，一直滴水。", "BEFORE", ["/images/demo-before-4.png"]),
        log("ASSIGN", "派单", "李慧", "COMMUNITY", now - 5.4 * D, "", "NONE", []),
        log("START", "开始处置", "王建国", "PROPERTY", now - 5.2 * D, "", "NONE", []),
        log("REPLY", "回复处理结果", "王建国", "PROPERTY", now - 5 * D, "更换阀芯，已试水无渗漏。", "AFTER", ["/images/demo-after-3.png"]),
        log("CONFIRM", "确认完成", "张明远", "STAFF", now - 4.6 * D, "已确认，维修及时。", "NONE", []),
      ],
    },
  ];

  const notifications = [
    { id: "nt-1", ticketId: "T20261127-0003", title: "工单待你确认", body: "「图书馆四层空调温度过低」物业已回复处理结果，请确认。", roles: ["STAFF", "COMMUNITY", "LEADER"], at: now - 3 * H, readBy: [] },
    { id: "nt-2", ticketId: "T20261129-0002", title: "新增安全隐患", body: "5 号楼东侧消防通道堆放纸箱，风险等级重大，需当日处理。", roles: ["PROPERTY", "COMMUNITY", "LEADER"], at: now - 40 * 60000, readBy: [] },
    { id: "nt-3", ticketId: "T20261129-0001", title: "新增报修", body: "3 号楼 402 卫生间水管渗漏，等待派单。", roles: ["PROPERTY", "COMMUNITY"], at: now - 2.5 * H, readBy: ["u-prop"] },
    { id: "nt-4", ticketId: "T20261128-0007", title: "工单即将超期", body: "「2 号楼 3 层走廊灯不亮」已超过处理时限 2 小时。", roles: ["PROPERTY", "COMMUNITY", "LEADER"], at: now - 1.8 * H, readBy: [] },
  ];

  return {
    version: 2,
    seededAt: now,
    profileId: "u-staff",
    seq: 20,
    profiles: PROFILES,
    zones: ZONES,
    tickets: tickets,
    notifications: notifications,
  };
}

module.exports = { buildSeed, PROFILES, ZONES };
