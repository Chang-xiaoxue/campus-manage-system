"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { fail, done, type ActionResult } from "@/lib/action-result";
import { text, id, int, num, isCode } from "@/lib/validation";

function back(msg: string): never {
  redirect(`/admin/zones?error=${encodeURIComponent(msg)}`);
}

function refresh() {
  revalidatePath("/admin/zones");
  revalidatePath("/admin");
  // 下拉与四色图都读这两张表
  revalidatePath("/inspection");
  revalidatePath("/ticket");
  revalidatePath("/repair");
  revalidatePath("/complaint");
  revalidatePath("/safety");
  revalidatePath("/zone-map");
}

/* ───────────────────────── 楼宇 ───────────────────────── */

export async function createBuildingAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const name = text(formData.get("name"), 20);
  const code = text(formData.get("code"), 16).toUpperCase();
  const orderNo = int(formData.get("orderNo"), 0, 0, 999);

  if (name.length < 1) return fail("请填写楼宇名称");
  if (!isCode(code)) return fail("楼宇编号只能包含字母、数字与短横线");

  const dup = await prisma.building.findUnique({ where: { code } });
  if (dup) return fail(`编号 ${code} 已被「${dup.name}」占用`);

  await prisma.building.create({ data: { name, code, orderNo, active: true } });
  refresh();
  return done(`已新增楼宇「${name}」`);
}

export async function updateBuildingAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const buildingId = id(formData.get("id"));
  const name = text(formData.get("name"), 20);
  const code = text(formData.get("code"), 16).toUpperCase();
  const orderNo = int(formData.get("orderNo"), 0, 0, 999);

  if (!buildingId) return fail("参数缺失");
  if (name.length < 1) return fail("请填写楼宇名称");
  if (!isCode(code)) return fail("楼宇编号只能包含字母、数字与短横线");

  const dup = await prisma.building.findFirst({
    where: { code, id: { not: buildingId } },
  });
  if (dup) return fail(`编号 ${code} 已被「${dup.name}」占用`);

  await prisma.building.update({
    where: { id: buildingId },
    data: { name, code, orderNo },
  });
  refresh();
  return done("楼宇已更新");
}

export async function toggleBuildingAction(formData: FormData) {
  await requireRole("COMMUNITY", "LEADER");
  const buildingId = id(formData.get("id"));
  if (!buildingId) back("参数缺失");

  const target = await prisma.building.findUnique({
    where: { id: buildingId },
    include: { zones: { where: { active: true }, select: { id: true } } },
  });
  if (!target) back("楼宇不存在");

  if (target.active && target.zones.length > 0) {
    back(`「${target.name}」下还有 ${target.zones.length} 个启用片区，请先停用片区`);
  }

  await prisma.building.update({
    where: { id: buildingId },
    data: { active: !target.active },
  });
  refresh();
  redirect("/admin/zones");
}

export async function deleteBuildingAction(formData: FormData) {
  await requireRole("LEADER");
  const buildingId = id(formData.get("id"));
  if (!buildingId) back("参数缺失");

  const zones = await prisma.zone.count({ where: { buildingId } });
  if (zones > 0) back(`该楼宇下还有 ${zones} 个片区，需先删除片区`);

  await prisma.building.delete({ where: { id: buildingId } });
  refresh();
  redirect("/admin/zones");
}

/* ───────────────────────── 片区 ───────────────────────── */

export async function createZoneAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const name = text(formData.get("name"), 30);
  const buildingId = id(formData.get("buildingId"));
  const areaRaw = text(formData.get("area"), 10);
  const area = areaRaw ? num(areaRaw, 0, 0, 100000) : null;

  if (name.length < 1) return fail("请填写片区名称");
  if (!buildingId) return fail("请选择所属楼宇");

  const building = await prisma.building.findUnique({ where: { id: buildingId } });
  if (!building) return fail("所选楼宇不存在");
  if (!building.active) return fail("该楼宇已停用，不能新增片区");

  const dup = await prisma.zone.findFirst({ where: { name, buildingId } });
  if (dup) return fail("同一楼宇下已有同名片区");

  await prisma.zone.create({ data: { name, buildingId, area, active: true } });
  refresh();
  return done(`已新增片区「${name}」`);
}

export async function updateZoneAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await requireRole("COMMUNITY", "LEADER");

  const zoneId = id(formData.get("id"));
  const name = text(formData.get("name"), 30);
  const buildingId = id(formData.get("buildingId"));
  const areaRaw = text(formData.get("area"), 10);
  const area = areaRaw ? num(areaRaw, 0, 0, 100000) : null;

  if (!zoneId) return fail("参数缺失");
  if (name.length < 1) return fail("请填写片区名称");
  if (!buildingId) return fail("请选择所属楼宇");

  const dup = await prisma.zone.findFirst({
    where: { name, buildingId, id: { not: zoneId } },
  });
  if (dup) return fail("同一楼宇下已有同名片区");

  await prisma.zone.update({
    where: { id: zoneId },
    data: { name, buildingId, area },
  });
  refresh();
  return done("片区已更新");
}

export async function toggleZoneAction(formData: FormData) {
  await requireRole("COMMUNITY", "LEADER");
  const zoneId = id(formData.get("id"));
  if (!zoneId) back("参数缺失");

  const target = await prisma.zone.findUnique({ where: { id: zoneId } });
  if (!target) back("片区不存在");

  await prisma.zone.update({
    where: { id: zoneId },
    data: { active: !target.active },
  });
  refresh();
  redirect("/admin/zones");
}

export async function deleteZoneAction(formData: FormData) {
  await requireRole("LEADER");
  const zoneId = id(formData.get("id"));
  if (!zoneId) back("参数缺失");

  const [inspections, tickets] = await Promise.all([
    prisma.inspect.count({ where: { zoneId } }),
    prisma.ticket.count({ where: { zoneId } }),
  ]);
  if (inspections > 0 || tickets > 0) {
    back(`该片区已有 ${inspections} 次检查、${tickets} 件工单，只能停用不能删除`);
  }

  await prisma.zone.delete({ where: { id: zoneId } });
  refresh();
  redirect("/admin/zones");
}
