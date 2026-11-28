"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Power, Trash2 } from "lucide-react";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
} from "@/components/ui/primitives";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { ActionResult } from "@/lib/action-result";
import {
  createBuildingAction,
  createZoneAction,
  deleteBuildingAction,
  deleteZoneAction,
  toggleBuildingAction,
  toggleZoneAction,
  updateBuildingAction,
  updateZoneAction,
} from "./actions";

export interface BuildingRow {
  id: string;
  name: string;
  code: string;
  orderNo: number;
  active: boolean;
  zoneCount: number;
}

export interface ZoneRow {
  id: string;
  name: string;
  buildingId: string;
  buildingName: string;
  area: number | null;
  active: boolean;
  inspections: number;
  tickets: number;
  openTickets: number;
}

const smallBtn =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50";
const dangerBtn =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-red-600 ring-1 ring-red-200 transition hover:bg-red-50";

function ErrLine({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-100">
      {msg}
    </p>
  );
}

function StatusTag({ active }: { active: boolean }) {
  return (
    <span
      className={
        active
          ? "rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-700"
          : "rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500"
      }
    >
      {active ? "启用" : "停用"}
    </span>
  );
}

export function ZoneAdmin({
  buildings,
  zones,
  canDelete,
}: {
  buildings: BuildingRow[];
  zones: ZoneRow[];
  canDelete: boolean;
}) {
  const router = useRouter();

  /* 楼宇 */
  const [bOpen, setBOpen] = useState<BuildingRow | "new" | null>(null);
  const [bCreateState, bCreate, bCreatePending] = useActionState<
    ActionResult | null,
    FormData
  >(createBuildingAction, null);
  const [bEditState, bEdit, bEditPending] = useActionState<ActionResult | null, FormData>(
    updateBuildingAction,
    null
  );

  /* 片区 */
  const [zOpen, setZOpen] = useState<ZoneRow | "new" | null>(null);
  const [zCreateState, zCreate, zCreatePending] = useActionState<
    ActionResult | null,
    FormData
  >(createZoneAction, null);
  const [zEditState, zEdit, zEditPending] = useActionState<ActionResult | null, FormData>(
    updateZoneAction,
    null
  );

  useEffect(() => {
    if (bCreateState?.ok || bEditState?.ok) {
      setBOpen(null);
      router.refresh();
    }
  }, [bCreateState, bEditState, router]);

  useEffect(() => {
    if (zCreateState?.ok || zEditState?.ok) {
      setZOpen(null);
      router.refresh();
    }
  }, [zCreateState, zEditState, router]);

  const editingBuilding = bOpen && bOpen !== "new" ? bOpen : null;
  const editingZone = zOpen && zOpen !== "new" ? zOpen : null;
  const activeBuildings = buildings.filter((b) => b.active);

  return (
    <>
      {/* ── 楼宇 ── */}
      <Card className="overflow-hidden pb-1">
        <CardHeader>
          <div>
            <CardTitle>楼宇</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              排序号决定四色图里的摆放顺序（小号在左上）
            </p>
          </div>
          <Button size="sm" variant="primary" onClick={() => setBOpen("new")}>
            <Plus size={13} />
            新增楼宇
          </Button>
        </CardHeader>

        <TableWrap>
          <Table>
            <thead>
              <tr>
                <Th className="w-16 text-right">排序</Th>
                <Th>楼宇名称</Th>
                <Th>编号</Th>
                <Th className="text-right">片区数</Th>
                <Th>状态</Th>
                <Th className="text-right">操作</Th>
              </tr>
            </thead>
            <tbody>
              {buildings.map((b) => (
                <tr key={b.id} className="transition hover:bg-slate-50/70">
                  <Td className="tnum text-right text-xs text-slate-500">{b.orderNo}</Td>
                  <Td className="text-[13px] font-medium text-slate-900">{b.name}</Td>
                  <Td className="text-xs text-slate-500 tnum">{b.code}</Td>
                  <Td className="tnum text-right text-xs text-slate-600">{b.zoneCount}</Td>
                  <Td>
                    <StatusTag active={b.active} />
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setBOpen(b)}
                        className={smallBtn}
                      >
                        <Pencil size={11} />
                        编辑
                      </button>
                      <form action={toggleBuildingAction}>
                        <input type="hidden" name="id" value={b.id} />
                        <button type="submit" className={smallBtn}>
                          <Power size={11} />
                          {b.active ? "停用" : "启用"}
                        </button>
                      </form>
                      {canDelete && (
                        <form
                          action={deleteBuildingAction}
                          onSubmit={(e) => {
                            if (!window.confirm(`确认删除楼宇「${b.name}」？此操作不可撤销。`))
                              e.preventDefault();
                          }}
                        >
                          <input type="hidden" name="id" value={b.id} />
                          <button type="submit" className={dangerBtn}>
                            <Trash2 size={11} />
                            删除
                          </button>
                        </form>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      </Card>

      {/* ── 片区 ── */}
      <Card className="overflow-hidden pb-1">
        <CardHeader>
          <div>
            <CardTitle>片区</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              片区是检查评价、四色图与工单定位的最小单位；停用后不再出现在下拉里，历史记录保留
            </p>
          </div>
          <Button
            size="sm"
            variant="primary"
            onClick={() => setZOpen("new")}
            disabled={activeBuildings.length === 0}
          >
            <Plus size={13} />
            新增片区
          </Button>
        </CardHeader>

        <TableWrap>
          <Table>
            <thead>
              <tr>
                <Th>片区名称</Th>
                <Th>所属楼宇</Th>
                <Th className="text-right">面积 m²</Th>
                <Th className="text-right">检查</Th>
                <Th className="text-right">未闭环工单</Th>
                <Th>状态</Th>
                <Th className="text-right">操作</Th>
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.id} className="transition hover:bg-slate-50/70">
                  <Td className="text-[13px] font-medium text-slate-900">{z.name}</Td>
                  <Td className="text-xs text-slate-500">{z.buildingName}</Td>
                  <Td className="tnum text-right text-xs text-slate-500">
                    {z.area !== null ? z.area : "—"}
                  </Td>
                  <Td className="tnum text-right text-xs text-slate-600">{z.inspections}</Td>
                  <Td className="tnum text-right text-xs text-slate-600">{z.openTickets}</Td>
                  <Td>
                    <StatusTag active={z.active} />
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1.5">
                      <button type="button" onClick={() => setZOpen(z)} className={smallBtn}>
                        <Pencil size={11} />
                        编辑
                      </button>
                      <form action={toggleZoneAction}>
                        <input type="hidden" name="id" value={z.id} />
                        <button type="submit" className={smallBtn}>
                          <Power size={11} />
                          {z.active ? "停用" : "启用"}
                        </button>
                      </form>
                      {canDelete && (
                        <form
                          action={deleteZoneAction}
                          onSubmit={(e) => {
                            if (!window.confirm(`确认删除片区「${z.name}」？此操作不可撤销。`))
                              e.preventDefault();
                          }}
                        >
                          <input type="hidden" name="id" value={z.id} />
                          <button type="submit" className={dangerBtn}>
                            <Trash2 size={11} />
                            删除
                          </button>
                        </form>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
              {zones.length === 0 && (
                <tr>
                  <Td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                    还没有片区，先新增楼宇再建片区
                  </Td>
                </tr>
              )}
            </tbody>
          </Table>
        </TableWrap>
        <p className="px-5 pb-3 pt-2 text-[11px] leading-relaxed text-slate-400">
          删除仅限「从未被使用」的片区；已有检查或工单的片区只能停用，避免历史数据失去定位。
        </p>
      </Card>

      {/* 楼宇弹窗 */}
      <Dialog open={!!bOpen} onOpenChange={(o) => !o && setBOpen(null)}>
        {bOpen && (
          <DialogContent
            title={editingBuilding ? `编辑「${editingBuilding.name}」` : "新增楼宇"}
            desc="编号全站唯一，用于对外标识，建议用 B01 这类短码"
          >
            <form
              action={editingBuilding ? bEdit : bCreate}
              className="space-y-3.5"
              key={editingBuilding?.id ?? "new-building"}
            >
              {editingBuilding && <input type="hidden" name="id" value={editingBuilding.id} />}
              <div>
                <Label htmlFor="b_name">
                  楼宇名称<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input
                  id="b_name"
                  name="name"
                  required
                  maxLength={20}
                  defaultValue={editingBuilding?.name ?? ""}
                  placeholder="如：1 号楼"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="b_code">
                    编号<span className="ml-0.5 text-red-500">*</span>
                  </Label>
                  <Input
                    id="b_code"
                    name="code"
                    required
                    maxLength={16}
                    defaultValue={editingBuilding?.code ?? ""}
                    placeholder="B01"
                  />
                </div>
                <div>
                  <Label htmlFor="b_order">排序号</Label>
                  <Input
                    id="b_order"
                    name="orderNo"
                    type="number"
                    min={0}
                    max={999}
                    defaultValue={editingBuilding?.orderNo ?? 0}
                  />
                </div>
              </div>
              <ErrLine msg={editingBuilding ? bEditState?.error : bCreateState?.error} />
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setBOpen(null)}>
                  取消
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={editingBuilding ? bEditPending : bCreatePending}
                >
                  {(editingBuilding ? bEditPending : bCreatePending) && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  保存
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>

      {/* 片区弹窗 */}
      <Dialog open={!!zOpen} onOpenChange={(o) => !o && setZOpen(null)}>
        {zOpen && (
          <DialogContent
            title={editingZone ? `编辑「${editingZone.name}」` : "新增片区"}
            desc="名称建议带上楼宇，如「1 号楼东片区」，四色图里会自动去掉重复前缀"
          >
            <form
              action={editingZone ? zEdit : zCreate}
              className="space-y-3.5"
              key={editingZone?.id ?? "new-zone"}
            >
              {editingZone && <input type="hidden" name="id" value={editingZone.id} />}
              <div>
                <Label htmlFor="z_name">
                  片区名称<span className="ml-0.5 text-red-500">*</span>
                </Label>
                <Input
                  id="z_name"
                  name="name"
                  required
                  maxLength={30}
                  defaultValue={editingZone?.name ?? ""}
                  placeholder="如：1 号楼东片区"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="z_building">
                    所属楼宇<span className="ml-0.5 text-red-500">*</span>
                  </Label>
                  <Select
                    id="z_building"
                    name="buildingId"
                    required
                    defaultValue={editingZone?.buildingId ?? ""}
                  >
                    <option value="" disabled>
                      请选择
                    </option>
                    {/* 编辑已停用楼宇下的片区时，把原楼宇也带上，否则下拉里选不到 */}
                    {buildings
                      .filter(
                        (b) => b.active || (editingZone && b.id === editingZone.buildingId)
                      )
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                          {b.active ? "" : "（已停用）"}
                        </option>
                      ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="z_area">面积 m²</Label>
                  <Input
                    id="z_area"
                    name="area"
                    inputMode="decimal"
                    defaultValue={editingZone?.area ?? ""}
                    placeholder="选填"
                  />
                </div>
              </div>
              <ErrLine msg={editingZone ? zEditState?.error : zCreateState?.error} />
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" onClick={() => setZOpen(null)}>
                  取消
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={editingZone ? zEditPending : zCreatePending}
                >
                  {(editingZone ? zEditPending : zCreatePending) && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  保存
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
