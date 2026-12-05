import { CgpaBreakdownItem, Probidhan } from '../types/cgpa';

/**
 * Computes cumulative weighted CGPA by summing (gpa * weight) / 100 across breakdown items.
 * Example: Sem 1 (3.30 at 5% = 0.165) + Simulated Sem 8 (4.00 at 10% = 0.40) = 0.565 -> 0.57.
 */
export function calculateWeightedCgpaFromBreakdown(
  breakdown: CgpaBreakdownItem[] | undefined | null
): number {
  if (!breakdown || breakdown.length === 0) return 0;
  const sum = breakdown.reduce((acc, item) => {
    const gpa = Number(item.gpa) || 0;
    const weight = Number(item.weight) || 0;
    return acc + (gpa * weight) / 100;
  }, 0);
  return Math.round(sum * 100) / 100;
}

/**
 * Computes cumulative weighted CGPA directly from semester GPAs and Probidhan weights.
 */
export function calculateWeightedCgpaFromWeights(
  semesterGpas: Record<number, number>,
  semesterWeights: Record<string, number> | undefined | null
): number {
  if (!semesterWeights) return 0;
  let sum = 0;
  for (let sem = 1; sem <= 8; sem += 1) {
    const gpa = Number(semesterGpas[sem] ?? 0);
    const weight = Number(semesterWeights[String(sem)] ?? 0);
    sum += (gpa * weight) / 100;
  }
  return Math.round(sum * 100) / 100;
}

/**
 * Formats Probidhan name for Student UI without version suffix (e.g. "Probidhan 2022").
 */
export function formatProbidhanName(name?: string | null): string {
  const cleaned = (name || '').trim();
  if (!cleaned) return 'Probidhan';
  if (/^probidhan\s+/i.test(cleaned)) {
    return cleaned.replace(/\s*\(v\d+\)\s*$/i, '').trim();
  }
  return `Probidhan ${cleaned.replace(/\s*\(v\d+\)\s*$/i, '').trim()}`;
}

/**
 * Sorts Probidhans with the latest year / createdAt first for default selection.
 */
export function sortProbidhansLatestFirst(probidhans: Probidhan[]): Probidhan[] {
  return [...probidhans].sort((a, b) => {
    const yearA = Number.parseInt(a.name.replace(/\D+/g, ''), 10);
    const yearB = Number.parseInt(b.name.replace(/\D+/g, ''), 10);
    if (!Number.isNaN(yearA) && !Number.isNaN(yearB) && yearA !== yearB) {
      return yearB - yearA;
    }
    const timeA = Date.parse(a.createdAt || '') || 0;
    const timeB = Date.parse(b.createdAt || '') || 0;
    if (timeA !== timeB) {
      return timeB - timeA;
    }
    return (b.version || 0) - (a.version || 0);
  });
}

export function clampGpa(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(4, Math.max(0, Math.round(value * 100) / 100));
}

export function getOrdinalSemesterLabel(sem: number): string {
  if (sem === 1) return '1st';
  if (sem === 2) return '2nd';
  if (sem === 3) return '3rd';
  return `${sem}th`;
}
