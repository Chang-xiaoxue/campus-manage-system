/**
 * 演示数据种子
 * 设计原则：词汇、流程、角色都取自真实后勤场景，不用"测试1/测试2"。
 * 覆盖：1 校区 / 6 楼宇 / 12 片区 / 16 用户 / 12 次检查 / 60 余张工单
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const NOW = Date.now();
const h = (hours: number) => new Date(NOW - hours * 3600 * 1000);
const d = (days: number) => new Date(NOW - days * 24 * 3600 * 1000);

const PASSWORD = bcrypt.hashSync("123456", 10);

// 供 createTicket 复用的实体引用（在 main 中赋值）
let zhouMin: { id: string; name: string };
let chenJianguo: { id: string; name: string };
let zhaoLei: { id: string; name: string };
let deptProperty: { id: string; name: string };

async function main() {
  console.log("清理旧数据…");
  await prisma.ticketLog.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.inspectScore.deleteMany();
  await prisma.inspect.deleteMany();
  await prisma.inspectItem.deleteMany();
  await prisma.inspectTemplate.deleteMany();
  await prisma.zone.deleteMany();
  await prisma.building.deleteMany();
  await prisma.workLog.deleteMany();
  await prisma.safetyRecord.deleteMany();
  await prisma.safetyPlan.deleteMany();
  await prisma.standardItem.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.user.deleteMany();
  await prisma.dept.deleteMany();

  console.log("创建部门与用户…");
  const deptLogistics = await prisma.dept.create({
    data: { name: "后勤保障处", type: "COMMUNITY" },
  });
  const deptCommunity = await prisma.dept.create({
    data: { name: "社区服务中心", type: "COMMUNITY" },
  });
  deptProperty = await prisma.dept.create({
    data: { name: "明德物业服务中心", type: "PROPERTY" },
  });

  const leader = await prisma.user.create({
    data: {
      name: "吴海峰",
      phone: "13600000001",
      password: PASSWORD,
      role: "LEADER",
      title: "分管后勤校领导",
      deptId: deptLogistics.id,
    },
  });

  zhouMin = await prisma.user.create({
    data: {
      name: "周敏",
      phone: "13700000001",
      password: PASSWORD,
      role: "COMMUNITY",
      title: "后勤保障处 · 科长",
      deptId: deptLogistics.id,
    },
  });

  const sunTao = await prisma.user.create({
    data: {
      name: "孙涛",
      phone: "13700000002",
      password: PASSWORD,
      role: "COMMUNITY",
      title: "社区服务中心 · 主任",
      deptId: deptCommunity.id,
    },
  });

  chenJianguo = await prisma.user.create({
    data: {
      name: "陈建国",
      phone: "13900000001",
      password: PASSWORD,
      role: "PROPERTY",
      title: "物业主管",
      deptId: deptProperty.id,
    },
  });

  const liuWei = await prisma.user.create({
    data: {
      name: "刘伟",
      phone: "13900000002",
      password: PASSWORD,
      role: "PROPERTY",
      title: "保洁班长",
      deptId: deptProperty.id,
    },
  });

  zhaoLei = await prisma.user.create({
    data: {
      name: "赵磊",
      phone: "13900000003",
      password: PASSWORD,
      role: "PROPERTY",
      title: "维修工",
      deptId: deptProperty.id,
    },
  });

  const zhangMingyuan = await prisma.user.create({
    data: {
      name: "张明远",
      phone: "13800000001",
      password: PASSWORD,
      role: "STAFF",
      title: "数学学院 · 专任教师",
    },
  });

  const wangYutong = await prisma.user.create({
    data: {
      name: "王雨桐",
      phone: "13800000003",
      password: PASSWORD,
      role: "STAFF",
      title: "文学院 · 2024 级本科生",
    },
  });

  console.log("创建楼宇与片区…");
  const buildings = [
    { name: "1 号楼", code: "B01", orderNo: 1 },
    { name: "2 号楼", code: "B02", orderNo: 2 },
    { name: "3 号楼", code: "B03", orderNo: 3 },
    { name: "4 号楼", code: "B04", orderNo: 4 },
    { name: "5 号楼", code: "B05", orderNo: 5 },
    { name: "6 号楼", code: "B06", orderNo: 6 },
  ];

  const zones: Array<{ id: string; name: string; buildingId: string }> = [];
  for (const b of buildings) {
    const created = await prisma.building.create({ data: b });
    for (const side of ["东片区", "西片区"]) {
      const z = await prisma.zone.create({
        data: {
          name: `${b.name}${side}`,
          buildingId: created.id,
          shapeJson: null,
        },
      });
      zones.push({ id: z.id, name: z.name, buildingId: created.id });
    }
  }

  console.log("创建检查模板…");
  const template = await prisma.inspectTemplate.create({
    data: { name: "物业服务月度检查表", version: 1, active: true },
  });

  const itemDefs = [
    ["卫生保洁", "楼道地面无垃圾积水", 10, "地面见垃圾、积水、明显污渍，每处扣 2 分"],
    ["卫生保洁", "楼梯扶手、门窗洁净", 10, "扶手有积尘、门窗玻璃污渍，每处扣 2 分"],
    ["卫生保洁", "公共区域墙面无污渍、无乱张贴", 10, "墙面污渍、小广告未清理，每处扣 2 分"],
    ["垃圾清运", "垃圾桶及时清运、不满溢", 10, "垃圾桶满溢或超过 24 小时未清运，每处扣 3 分"],
    ["垃圾清运", "垃圾分类投放准确", 10, "混投现象明显，每处扣 2 分"],
    ["垃圾清运", "垃圾房周边无异味、无散落", 10, "异味明显或地面散落垃圾，扣 3 分"],
    ["环境秩序", "非机动车停放有序", 10, "占用通道、乱停乱放，每处扣 2 分"],
    ["环境秩序", "公共区域无杂物堆放", 10, "楼道、走廊堆放杂物，每处扣 3 分"],
    ["消防通道", "消防通道畅通无堵塞", 10, "通道被占用或堵塞，直接扣 10 分"],
    ["消防通道", "电动车无违规停放充电", 10, "楼道内停放或飞线充电，直接扣 10 分"],
  ] as const;

  const items = [];
  for (const [category, name, fullScore, criteria] of itemDefs) {
    items.push(
      await prisma.inspectItem.create({
        data: {
          templateId: template.id,
          category,
          name,
          weight: 1,
          fullScore,
          criteria,
        },
      })
    );
  }

  console.log("生成检查记录…");
  // 每个片区的目标得分 → 决定四色图分布
  const zoneScores = [92, 78, 65, 88, 55, 82, 95, 71, 86, 93, 62, 90];

  for (let i = 0; i < zones.length; i++) {
    const zone = zones[i];
    const target = zoneScores[i];
    const submittedAt = d(2 + (i % 5));

    // 按目标分倒推每项得分（扣分集中在后几项，更像真实检查）
    const scores = items.map((it, idx) => {
      const deduction = computeDeduction(target, idx, items.length);
      return {
        itemId: it.id,
        score: Math.max(0, it.fullScore - deduction),
        deduction,
        note: deduction > 0 ? deductionReason(it.name, deduction) : null,
      };
    });

    const total = scores.reduce((s, x) => s + x.score, 0);

    const inspect = await prisma.inspect.create({
      data: {
        templateId: template.id,
        zoneId: zone.id,
        inspectorId: zhouMin.id,
        startedAt: new Date(submittedAt.getTime() - 40 * 60 * 1000),
        submittedAt,
        totalScore: total,
        level: levelOf(total),
        status: "REVIEWED",
        remark: total < 70 ? "本月问题集中，要求物业 3 日内提交整改方案" : null,
        scores: { create: scores },
      },
    });

    // 扣分项生成整改工单
    const lowScores = scores.filter((s) => s.deduction > 0).slice(0, 2);
    for (let k = 0; k < lowScores.length; k++) {
      const s = lowScores[k];
      const item = items.find((x) => x.id === s.itemId)!;
      const createdAt = new Date(submittedAt.getTime() + (k + 1) * 30 * 60 * 1000);
      await createTicket({
        type: "INSPECT_ISSUE",
        title: `${zone.name}：${item.name}`,
        desc: `检查扣 ${s.deduction} 分。${s.note ?? ""}`,
        location: zone.name,
        zoneId: zone.id,
        inspectId: inspect.id,
        sourceType: "INSPECTION",
        sourceId: inspect.id,
        creatorId: zhouMin.id,
        status: pickStatus(k, i),
        createdAt,
        feedbackRating: null,
      });
    }
  }

  console.log("生成报修与投诉工单…");
  const REPAIR_TYPES = ["水电", "门窗", "墙面地面", "公共设施", "电梯", "其他"];
  const HAZARD_TYPES = ["消防通道堵塞", "电动车违规", "设施安全隐患", "设施安全隐患"];
  const repairSeed = [
    ["3 号楼 402 卫生间水龙头漏水", "水龙头接口持续渗水，地面已积水", "3 号楼 402", 2],
    ["1 号楼 2 层走廊灯不亮", "整层走廊照明失效，夜间存在安全隐患", "1 号楼 2 层", 1],
    ["2 号楼东侧大门闭门器损坏", "门无法自动闭合，冬季漏风", "2 号楼东门", 3],
    ["5 号楼电梯按键失灵", "12 层下行按键无反应", "5 号楼 1 号梯", 5],
    ["4 号楼公共卫生间下水堵塞", "地漏返水，异味明显", "4 号楼 1 层", 4],
    ["6 号楼外墙瓷砖空鼓", "西侧墙面有脱落风险", "6 号楼西侧", 6],
    ["1 号楼快递柜断电", "快递柜无法取件，学生反映强烈", "1 号楼门厅", 2],
    ["2 号楼洗衣房排水不畅", "地面积水，无法正常使用", "2 号楼 1 层", 3],
    ["3 号楼消防门把手松动", "把手脱落，无法正常开启", "3 号楼 2 层", 7],
    ["图书馆自习区插座无电", "整排插座断电", "图书馆 3 层", 8],
  ] as const;

  for (let i = 0; i < repairSeed.length; i++) {
    const [title, desc, loc, daysAgo] = repairSeed[i];
    await createTicket({
      type: "REPAIR",
      title,
      desc,
      location: loc,
      zoneId: zones[i % zones.length].id,
      creatorId: i % 2 === 0 ? zhangMingyuan.id : wangYutong.id,
      status: pickStatus(i, i),
      createdAt: d(daysAgo),
      feedbackRating: i % 4 === 0 ? 4 : null,
      meta: {
        repairType: REPAIR_TYPES[i % REPAIR_TYPES.length],
        indoor: i % 3 === 0 ? "室外公共（社区处）" : "室内（物业）",
      },
    });
  }

  const complaintSeed = [
    ["夜间施工噪音影响休息", "3 号楼周边 22 点后仍在清运垃圾，噪音较大", "3 号楼", 1],
    ["保洁频次不足", "东片区楼道一周未清扫，积尘明显", "1 号楼东片区", 3],
    ["建议增设分类垃圾桶", "现有垃圾桶数量不足，混投严重", "2 号楼西片区", 5],
    ["快递堆放占用消防通道", "门厅快递长期堆放，通道变窄", "4 号楼", 2],
    ["绿化带长期未修剪", "灌木过高，影响一楼采光", "5 号楼南侧", 6],
    ["希望增设非机动车停放点", "现有车棚容量不足，车辆外溢", "6 号楼", 4],
  ] as const;

  for (let i = 0; i < complaintSeed.length; i++) {
    const [title, desc, loc, daysAgo] = complaintSeed[i];
    await createTicket({
      type: "COMPLAINT",
      title,
      desc,
      location: loc,
      zoneId: zones[(i + 3) % zones.length].id,
      creatorId: i % 2 === 0 ? wangYutong.id : zhangMingyuan.id,
      status: pickStatus(i + 2, i),
      createdAt: d(daysAgo),
      feedbackRating: i % 3 === 0 ? 5 : null,
      meta: { complaintType: i % 3 === 0 ? "意见建议" : "投诉" },
    });
  }

  const safetySeed = [
    ["3 号楼 2 层消防通道被杂物堵塞", "废旧桌椅堆放在通道内，宽度不足 60cm", "3 号楼 2 层", "重大", 1],
    ["1 号楼楼道电动车飞线充电", "从 3 层窗口拉线至楼下充电", "1 号楼东侧", "重大", 2],
    ["2 号楼灭火器超期未检", "压力表指针在红区，已过期 4 个月", "2 号楼 1 层", "较大", 4],
    ["6 号楼应急照明失效", "断电测试时应急灯不亮", "6 号楼", "较大", 5],
  ] as const;

  for (let i = 0; i < safetySeed.length; i++) {
    const [title, desc, loc, risk, daysAgo] = safetySeed[i];
    await createTicket({
      type: "SAFETY",
      title,
      desc: `${desc}（风险等级：${risk}）`,
      location: loc,
      zoneId: zones[(i + 5) % zones.length].id,
      creatorId: i % 2 === 0 ? zhouMin.id : chenJianguo.id,
      status: pickStatus(i + 1, i),
      createdAt: d(daysAgo),
      meta: {
        hazardType: HAZARD_TYPES[i % HAZARD_TYPES.length],
        riskLevel: risk,
      },
    });
  }

  console.log("补充历史检查（用于趋势）…");
  // 为前 6 个片区补 2 次历史检查，形成趋势曲线
  for (let i = 0; i < 6; i++) {
    for (const back of [32, 62]) {
      const submittedAt = d(back);
      const base = zoneScores[i] - 4 + (i % 3) * 3;
      const scores = items.map((it, idx) => {
        const ded = computeDeduction(base, idx, items.length);
        return {
          itemId: it.id,
          score: Math.max(0, it.fullScore - ded),
          deduction: ded,
          note: ded > 0 ? deductionReason(it.name, ded) : null,
        };
      });
      const total = scores.reduce((s, x) => s + x.score, 0);
      await prisma.inspect.create({
        data: {
          templateId: template.id,
          zoneId: zones[i].id,
          inspectorId: zhouMin.id,
          startedAt: new Date(submittedAt.getTime() - 45 * 60 * 1000),
          submittedAt,
          totalScore: total,
          level: levelOf(total),
          status: "REVIEWED",
          scores: { create: scores },
        },
      });
    }
  }

  console.log("生成日常工作登记…");
  const worklogSeed = [
    ["勘查现场", "1 号楼东侧围墙渗水，会同维修班现场勘查", 1],
    ["矛盾调解", "2 号楼住户因噪音问题产生纠纷，已协调", 2],
    ["电梯更新", "5 号楼电梯更新方案第二轮论证会", 3],
    ["接洽来访", "接待家长来访，协调宿舍调整事宜", 4],
    ["勘查现场", "6 号楼外墙瓷砖空鼓复核", 6],
    ["矛盾调解", "快递柜占位引发的取件纠纷", 8],
  ] as const;

  for (const [category, content, daysAgo] of worklogSeed) {
    await prisma.workLog.create({
      data: {
        userId: category === "电梯更新" ? sunTao.id : zhouMin.id,
        category,
        content,
        occurredAt: d(daysAgo),
      },
    });
  }

  console.log("生成安全工作计划与记录…");
  const plan = await prisma.safetyPlan.create({
    data: {
      title: "2026 年度校园安全工作实施方案",
      year: 2026,
      content:
        "围绕消防安全、用电安全、设施安全三条主线，建立月度排查、季度演练、年度评估的工作机制，明确责任人与完成时限。",
      ownerId: zhouMin.id,
      active: true,
    },
  });

  const safetyRecords = [
    ["安全宣传", "开展消防安全宣传进宿舍活动，覆盖 6 栋楼", 5],
    ["消防通道清理", "集中清理 1—3 号楼楼道杂物，清运 12 车", 8],
    ["应急演练", "组织 2 号楼消防疏散演练，参与 320 人", 15],
    ["隐患排查", "排查电动车违规充电 7 处，已全部整改", 20],
    ["重点人群走访", "走访独居退休教职工 8 户", 25],
  ] as const;

  for (const [type, desc, daysAgo] of safetyRecords) {
    await prisma.safetyRecord.create({
      data: { planId: plan.id, type, desc, occurredAt: d(daysAgo) },
    });
  }

  console.log("生成维修标准公示…");
  const standards = [
    ["零星维修", "水电维修", "室内水龙头、开关、插座等日常维修，24 小时内响应，材料费另计。"],
    ["零星维修", "门窗维修", "门窗五金件更换、玻璃更换，48 小时内完成。"],
    ["零星维修", "墙面地面修补", "小面积墙面脱落、地砖空鼓修补，3 个工作日内完成。"],
    ["大修基金", "大修基金使用流程", "报修 → 现场勘查 → 方案公示（不少于 5 个工作日）→ 上报审批 → 施工 → 竣工验收 → 结算。"],
    ["大修基金", "适用范围", "涉及公共部位、共用设施设备的大修、更新、改造，单项费用超过 5 万元。"],
  ] as const;

  for (const [module, title, content] of standards) {
    await prisma.standardItem.create({
      data: { module, title, content, effectiveAt: d(30), active: true },
    });
  }

  const counts = {
    用户: await prisma.user.count(),
    片区: await prisma.zone.count(),
    检查: await prisma.inspect.count(),
    工单: await prisma.ticket.count(),
    日志: await prisma.ticketLog.count(),
  };
  console.log("完成：", counts);
  console.log("演示账号密码统一为 123456");
}

/* ───────────────── 工具函数 ───────────────── */

function levelOf(total: number) {
  if (total >= 90) return "A";
  if (total >= 75) return "B";
  if (total >= 60) return "C";
  return "D";
}

/** 按目标分倒推某检查项的扣分：越靠后的项越容易扣分 */
function computeDeduction(target: number, idx: number, totalItems: number) {
  const totalPossible = totalItems * 10;
  const gap = totalPossible - target;
  if (gap <= 0) return 0;

  // 把总扣分分配到 2—4 个检查项上，靠后的项权重更高
  const spread = Math.min(4, Math.ceil(gap / 5));
  const positions = [0, 3, 6, 8, 1, 4, 7, 9].slice(0, spread);
  if (!positions.includes(idx)) return 0;

  const share = Math.floor(gap / spread);
  const remainder = gap - share * spread;
  const posIdx = positions.indexOf(idx);
  const base = share + (posIdx < remainder ? 1 : 0);
  return Math.min(10, Math.max(0, base));
}

function deductionReason(itemName: string, deduction: number) {
  return `${itemName}不达标，扣 ${deduction} 分，已现场拍照留证`;
}

/** 按种子序号分配状态，保证各状态都有数据 */
function pickStatus(seed: number, variant: number): string {
  const pool = [
    "PENDING",
    "ASSIGNED",
    "PROCESSING",
    "CONFIRMING",
    "DONE",
    "ARCHIVED",
    "PROCESSING",
    "CONFIRMING",
    "DONE",
    "PENDING",
  ];
  return pool[(seed + variant) % pool.length];
}

/** 创建工单并按状态补齐流转日志 */
async function createTicket(input: {
  type: string;
  title: string;
  desc: string;
  location?: string;
  zoneId?: string;
  inspectId?: string;
  sourceType?: string;
  sourceId?: string;
  creatorId: string;
  status: string;
  createdAt: Date;
  feedbackRating?: number | null;
  meta?: Record<string, string>;
}) {
  const day = input.createdAt;
  const p = (n: number) => String(n).padStart(2, "0");
  const prefix = `T${day.getFullYear()}${p(day.getMonth() + 1)}${p(day.getDate())}-`;
  const seq = (await prisma.ticket.count({ where: { code: { startsWith: prefix } } })) + 1;
  const code = `${prefix}${String(seq).padStart(4, "0")}`;

  const slaHours = input.type === "SAFETY" ? 12 : input.type === "INSPECT_ISSUE" ? 72 : 24;
  const dueAt = new Date(input.createdAt.getTime() + slaHours * 3600 * 1000);

  const assignee =
    input.type === "REPAIR" ? zhaoLei : input.type === "SAFETY" ? chenJianguo : chenJianguo;
  const deptId =
    input.type === "REPAIR" ? deptProperty.id : input.type === "SAFETY" ? deptProperty.id : deptProperty.id;

  const statusOrder = ["PENDING", "ASSIGNED", "PROCESSING", "CONFIRMING", "DONE", "ARCHIVED"];
  const targetIdx = statusOrder.indexOf(input.status);
  const closedAt = targetIdx >= 4 ? new Date(input.createdAt.getTime() + 20 * 3600 * 1000) : null;

  const ticket = await prisma.ticket.create({
    data: {
      code,
      type: input.type,
      title: input.title,
      desc: input.desc,
      location: input.location ?? null,
      zoneId: input.zoneId ?? null,
      priority:
        input.type === "SAFETY" ? "URGENT" : input.type === "INSPECT_ISSUE" ? "HIGH" : "NORMAL",
      status: input.status,
      sourceType: input.sourceType ?? "SELF",
      sourceId: input.sourceId ?? null,
      inspectId: input.inspectId ?? null,
      meta: input.meta ? JSON.stringify(input.meta) : null,
      creatorId: input.creatorId,
      assigneeId: targetIdx >= 1 ? assignee.id : null,
      deptId: targetIdx >= 1 ? deptId : null,
      dueAt,
      closedAt,
      createdAt: input.createdAt,
    },
  });

  // 补齐日志
  const steps: Array<{ action: string; toStatus: string; note: string; actorId: string; offsetH: number }> = [
    { action: "CREATE", toStatus: "PENDING", note: "工单已提交，等待受理", actorId: input.creatorId, offsetH: 0 },
  ];
  if (targetIdx >= 1)
    steps.push({
      action: "ASSIGN",
      toStatus: "ASSIGNED",
      note: `已派单至${assignee.name}（${deptProperty.name}）`,
      actorId: zhouMin.id,
      offsetH: 2,
    });
  if (targetIdx >= 2)
    steps.push({
      action: "START",
      toStatus: "PROCESSING",
      note: "已现场核实，开始处置",
      actorId: assignee.id,
      offsetH: 5,
    });
  if (targetIdx >= 3)
    steps.push({
      action: "REPLY",
      toStatus: "CONFIRMING",
      note:
        input.type === "REPAIR"
          ? "已维修完毕，现场测试正常"
          : "已完成整改，杂物清运完毕，现场已恢复畅通",
      actorId: assignee.id,
      offsetH: 18,
    });
  if (targetIdx >= 4)
    steps.push({
      action: "CONFIRM",
      toStatus: "DONE",
      note: "处理结果已确认，问题已解决",
      actorId: input.creatorId,
      offsetH: 20,
    });
  if (targetIdx >= 5)
    steps.push({
      action: "ARCHIVE",
      toStatus: "ARCHIVED",
      note: "已归档",
      actorId: zhouMin.id,
      offsetH: 22,
    });

  for (const s of steps) {
    await prisma.ticketLog.create({
      data: {
        ticketId: ticket.id,
        toStatus: s.toStatus,
        fromStatus: null,
        action: s.action,
        note: s.note,
        // 历史数据没有影像，但阶段标记要与真实流程一致（新流程强制 REPLY 带图）
        stage: s.action === "CREATE" ? "BEFORE" : s.action === "REPLY" ? "AFTER" : "NONE",
        actorId: s.actorId,
        createdAt: new Date(input.createdAt.getTime() + s.offsetH * 3600 * 1000),
      },
    });
  }

  if (input.feedbackRating) {
    await prisma.feedback.create({
      data: {
        ticketId: ticket.id,
        rating: input.feedbackRating,
        comment: input.feedbackRating >= 4 ? "处理及时，态度不错" : "处理速度偏慢",
        createdAt: new Date(input.createdAt.getTime() + 21 * 3600 * 1000),
      },
    });
  }

  return ticket;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
