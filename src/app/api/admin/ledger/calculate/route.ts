import { json, readJson, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";

type InputLine = {
  label?: string; category?: string; activity?: number; unit?: string; factorKey?: string;
  dataClass?: "A" | "B" | "C" | "D"; source?: string; excluded?: boolean;
  reperformed?: boolean;
};

/** Recalculate and save only an unpublished draft. Every line needs its evidence citation. */
export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;
  const body = await readJson<{ ledgerId?: string; periodStart?: string; periodEnd?: string; lines?: InputLine[] }>(request);
  if (!body?.ledgerId || !Array.isArray(body.lines)) return json({ error: "A ledger and calculation lines are required." }, 400);
  try {
    const ledger = await store.saveLedgerCalculation({
      ledgerId: body.ledgerId,
      enteredBy: caller.staff.name,
      staffId: caller.staff.id,
      periodStart: String(body.periodStart ?? ""),
      periodEnd: String(body.periodEnd ?? ""),
      lines: body.lines.map((line) => ({
        label: String(line.label ?? ""), category: String(line.category ?? ""),
        activity: Number(line.activity), unit: String(line.unit ?? ""), factorKey: String(line.factorKey ?? ""),
        dataClass: line.dataClass ?? "D", source: String(line.source ?? ""), excluded: Boolean(line.excluded), reperformed: Boolean(line.reperformed),
      })),
    });
    return json({ ok: true, total: ledger.total_tco2e, allowance: ledger.margin_tco2e, coverageTonnes: ledger.credit_need_tco2e });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Calculation could not be saved." }, 400);
  }
}
