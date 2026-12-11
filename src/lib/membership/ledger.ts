/**
 * Ledger arithmetic. Kept pure and separate from storage so the same code
 * produces the member's number, the admin worksheet and the pool total.
 *
 * The margin is half the root-sum-square of the line uncertainties, capped at
 * ten percent of the total. It is calculated, never typed.
 */

import type { Ledger, LedgerLine } from "./types";

export const MARGIN_CAP = 0.1;

export function lineSum(lines: LedgerLine[]): number {
  return round3(lines.filter((l) => !l.is_excluded).reduce((sum, l) => sum + l.tco2e, 0));
}

export function computeMargin(lines: LedgerLine[]): number {
  const included = lines.filter((l) => !l.is_excluded);
  const total = included.reduce((sum, l) => sum + l.tco2e, 0);
  const rss = Math.sqrt(
    included.reduce((sum, l) => sum + Math.pow((l.tco2e * l.uncertainty_pct) / 100, 2), 0),
  );
  return round3(Math.min(total * MARGIN_CAP, rss / 2));
}

export function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/** Fills the stored totals from the lines. The database does the same in SQL. */
export function hydrate(ledger: Ledger): Ledger {
  const lines = ledger.lines.map((l) => ({ ...l, ledger_id: ledger.id }));
  const total = lineSum(lines);
  const margin = computeMargin(lines);
  return {
    ...ledger,
    lines,
    total_tco2e: total,
    margin_tco2e: margin,
    credit_need_tco2e: round3(total + margin),
  };
}

export function byCategory(lines: LedgerLine[]): Array<{ category: string; tco2e: number }> {
  const map = new Map<string, number>();
  for (const l of lines) {
    if (l.is_excluded) continue;
    map.set(l.category, round3((map.get(l.category) ?? 0) + l.tco2e));
  }
  return Array.from(map.entries())
    .map(([category, tco2e]) => ({ category, tco2e }))
    .sort((a, b) => b.tco2e - a.tco2e);
}

/** Plan caps. The number a member is measured against, not a price. */
export const PLAN_CAP_TCO2E: Record<string, number> = { one: 220, two: 320 };
