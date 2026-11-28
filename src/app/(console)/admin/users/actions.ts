"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ROLE } from "@/lib/constants";
import { fail, done, type ActionResult } from "@/lib/action-result";
import { text, optText, id, inList, isPhone } from "@/lib/validation";

const ROLES = Object.values(ROLE);
const DEFAULT_PASSWORD = "123456";

/** 新增平台用户 */
export async function createUserAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const me = await requireRole("COMMUNITY", "LEADER");

  const name = text(formData.get("name"), 20);
  const phone = text(formData.get("phone"), 11);
  const role = inList(formData.get("role"), ROLES);
  const title = optText(formData.get("title"), 30);
  const deptId = id(formData.get("deptId"));
  const password = text(formData.get("password"), 64) || DEFAULT_PASSWORD;

  if (name.length < 2) return fail("请填写真实姓名（至少 2 个字）");
  if (!isPhone(phone)) return fail("手机号格式不正确");
  if (!role) return fail("角色取值非法");
  if (password.length < 6) return fail("初始密码至少 6 位");
  // 仅领导可创建领导账号，避免社区处自助提权
  if (role === ROLE.LEADER && me.role !== ROLE.LEADER) {
    return fail("只有领导账号可以新增领导");
  }

  const exists = await prisma.user.findUnique({ where: { phone } });
  if (exists) return fail("该手机号已被占用");

  if (deptId) {
    const dept = await prisma.dept.findUnique({ where: { id: deptId } });
    if (!dept) return fail("所选部门不存在");
  }

  try {
    await prisma.user.create({
      data: {
        name,
        phone,
        role,
        title,
        deptId: deptId || null,
        password: await bcrypt.hash(password, 10),
        active: true,
      },
    });
  } catch {
    return fail("创建失败，请稍后重试");
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return done(`已创建账号「${name}」，初始密码 ${password}`);
}

/** 编辑基础资料与角色 */
export async function updateUserAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const me = await requireRole("COMMUNITY", "LEADER");

  const userId = id(formData.get("id"));
  const name = text(formData.get("name"), 20);
  const role = inList(formData.get("role"), ROLES);
  const title = optText(formData.get("title"), 30);
  const deptId = id(formData.get("deptId"));

  if (!userId) return fail("参数缺失");
  if (name.length < 2) return fail("请填写真实姓名（至少 2 个字）");
  if (!role) return fail("角色取值非法");

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return fail("用户不存在");

  // 领导账号只能由领导调整
  if ((target.role === ROLE.LEADER || role === ROLE.LEADER) && me.role !== ROLE.LEADER) {
    return fail("只有领导账号可以调整领导角色");
  }
  // 不能改自己的角色，避免把自己降权后锁在系统外
  if (target.id === me.id && role !== target.role) {
    return fail("不能修改自己的角色，请让其他领导操作");
  }
  // 系统必须至少保留一个启用的领导
  if (target.role === ROLE.LEADER && role !== ROLE.LEADER) {
    const leaders = await prisma.user.count({
      where: { role: ROLE.LEADER, active: true },
    });
    if (leaders <= 1) return fail("系统至少需要保留一个领导账号");
  }

  if (deptId) {
    const dept = await prisma.dept.findUnique({ where: { id: deptId } });
    if (!dept) return fail("所选部门不存在");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { name, role, title, deptId: deptId || null },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return done("资料已更新");
}

/** 启用 / 停用账号 */
export async function toggleUserAction(formData: FormData) {
  const me = await requireRole("COMMUNITY", "LEADER");
  const userId = id(formData.get("id"));
  if (!userId) return;

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return;
  // 不能停用自己，也不能停用领导（避免把自己锁在系统外）
  if (target.id === me.id) return;
  if (target.role === ROLE.LEADER && me.role !== ROLE.LEADER) return;

  if (target.active && target.role === ROLE.LEADER) {
    const leaders = await prisma.user.count({
      where: { role: ROLE.LEADER, active: true },
    });
    if (leaders <= 1) return;
  }

  await prisma.user.update({
    where: { id: userId },
    data: { active: !target.active },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
}

/** 重置密码为默认值 */
export async function resetPasswordAction(formData: FormData) {
  const me = await requireRole("COMMUNITY", "LEADER");
  const userId = id(formData.get("id"));
  if (!userId) return;

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return;
  if (target.role === ROLE.LEADER && me.role !== ROLE.LEADER) return;

  await prisma.user.update({
    where: { id: userId },
    data: { password: await bcrypt.hash(DEFAULT_PASSWORD, 10) },
  });

  revalidatePath("/admin/users");
}
