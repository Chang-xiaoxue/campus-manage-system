import { LEVEL_THRESHOLD, type Level } from "@/lib/constants";

/** 按百分制得分换算四色等级 */
export function calcLevel(total: number): Level {
  if (total >= LEVEL_THRESHOLD.A) return "A";
  if (total >= LEVEL_THRESHOLD.B) return "B";
  if (total >= LEVEL_THRESHOLD.C) return "C";
  return "D";
}

export interface ScoreInput {
  weight: number;
  fullScore: number;
  score: number;
}

/**
 * 加权得分（百分制）
 * 总分 = Σ(得分 × 权重) / Σ(满分 × 权重) × 100
 */
export function weightedTotal(items: ScoreInput[]): number {
  const totalWeighted = items.reduce((s, i) => s + i.fullScore * i.weight, 0);
  if (totalWeighted === 0) return 0;
  const gained = items.reduce((s, i) => s + i.score * i.weight, 0);
  return Math.round((gained / totalWeighted) * 1000) / 10;
}

/** 得分 → 一句话结论 */
export function scoreSummary(total: number): string {
  const level = calcLevel(total);
  const map: Record<Level, string> = {
    A: "整体保持良好，继续保持",
    B: "总体达标，个别项目需注意",
    C: "存在明显扣分项，需限期整改",
    D: "问题较多，须立即整改并复查",
  };
  return map[level];
}

/** 距离下一档还差多少分（用于引导整改） */
export function gapToNext(total: number): { next: Level; gap: number } | null {
  if (total < LEVEL_THRESHOLD.C) return { next: "C", gap: round1(LEVEL_THRESHOLD.C - total) };
  if (total < LEVEL_THRESHOLD.B) return { next: "B", gap: round1(LEVEL_THRESHOLD.B - total) };
  if (total < LEVEL_THRESHOLD.A) return { next: "A", gap: round1(LEVEL_THRESHOLD.A - total) };
  return null;
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}
