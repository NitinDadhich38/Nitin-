/**
 * Ledger arithmetic. Kept pure and separate from storage so the same code
 * produces the member's number, the admin worksheet and the pool total.
 *
 * New drafts use the uncapped sum of the method's per-line working allowances.
 * Historical v1 ledgers retain their original half-RSS/cap calculation.
 */

import type { Ledger, LedgerLine } from "./types";
import { isCompleteTwelveMonthPeriod, methodFactor } from "./method-factors";

export const METHOD_VERSION = "PRAN Personal Footprint Method v1.1 (internal implementation)";

export function lineSum(lines: LedgerLine[]): number {
  return round3(lines.filter((l) => !l.is_excluded).reduce((sum, l) => sum + l.tco2e, 0));
}

export function computeMargin(lines: LedgerLine[]): number {
  const included = lines.filter((l) => !l.is_excluded);
  // Use a transparent worst-case sum of the stated line allowances. The v1
  // half-RSS/cap assumed independent errors and could understate shared-factor
  // and systematic uncertainty. These allowances are not confidence intervals.
  return round3(included.reduce((sum, line) => {
    const pct = Number(line.uncertainty_pct);
    if (!Number.isFinite(pct) || pct < 0) throw new Error(`Invalid uncertainty on ${line.label}`);
    return sum + Math.abs(line.tco2e) * pct / 100;
  }, 0));
}

export function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/** Fills the stored totals from the lines. The database does the same in SQL. */
export function hydrate(ledger: Ledger): Ledger {
  const lines = ledger.lines.map((l) => ({ ...l, ledger_id: ledger.id }));
  const total = lineSum(lines);
  // Preserve published v1 behavior. New v1.1 drafts use the conservative
  // allowance above, so a code update never silently rewrites old member views.
  const margin = ledger.method_version.startsWith("PRAN Personal Footprint Method v1.1")
    ? computeMargin(lines)
    : computeLegacyMargin(lines);
  return {
    ...ledger,
    lines,
    total_tco2e: total,
    margin_tco2e: margin,
    // The methodology defines the operational requirement as whole tonnes,
    // rounded upward. This is a coverage quantity, not a created credit.
    credit_need_tco2e: Math.ceil(total + margin),
  };
}

function computeLegacyMargin(lines: LedgerLine[]): number {
  const included = lines.filter((l) => !l.is_excluded);
  const total = included.reduce((sum, l) => sum + l.tco2e, 0);
  const rss = Math.sqrt(included.reduce((sum, l) => sum + Math.pow((l.tco2e * l.uncertainty_pct) / 100, 2), 0));
  return round3(Math.min(total * 0.1, rss / 2));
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

/** Human release checks for a new draft; these do not validate the source method. */
export function ledgerReviewErrors(ledger: Ledger, reviewerName?: string): string[] {
  const errors: string[] = [];
  if (!ledger.lines.some(line => !line.is_excluded && line.tco2e > 0)) errors.push("Add at least one activity line.");
  if (!isCompleteTwelveMonthPeriod(ledger.period_start ?? "", ledger.period_end ?? "")) errors.push("Record one complete twelve-month reporting period.");
  if (ledger.lines.some((line) => !line.source_label?.trim() || !methodFactor(line.factor_key))) errors.push("Every line needs a source note and a listed factor key.");
  if (ledger.lines.some(line => !line.is_excluded && ["grid_in_2025_26", "t_and_d_2023_24"].includes(line.factor_key)))
    errors.push("Replace provisional grid values with a documented calculation for the reporting year.");
  const largest = [...ledger.lines.filter((line) => !line.is_excluded)].sort((a, b) => b.tco2e - a.tco2e).slice(0, 3);
  if (largest.some((line) => !line.reperformed)) errors.push("Re-perform the three largest included lines from their source evidence.");
  if (ledger.assumptions.some((assumption) => assumption.status === "open")) errors.push("Resolve or record every open assumption.");
  if (!ledger.prepared_by || ledger.prepared_by === "Not independently checked") errors.push("Record the preparer.");
  if (reviewerName && (!reviewerName.trim() || reviewerName.trim().toLowerCase() === ledger.prepared_by.trim().toLowerCase())) errors.push("A different staff reviewer must sign off this draft.");
  return errors;
}

/** Plan caps. The number a member is measured against, not a price. */
export const PLAN_CAP_TCO2E: Record<string, number> = { one: 220, two: 320 };
