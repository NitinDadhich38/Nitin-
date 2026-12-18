"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { calculateActivity, isCompleteTwelveMonthPeriod, METHOD_FACTORS, METHOD_UNCERTAINTY_PCT } from "@/lib/membership/method-factors";

type Line = { label: string; category: string; activity: string; factorKey: string; dataClass: "A" | "B" | "C" | "D"; source: string; excluded: boolean; reperformed: boolean };
const blank = (): Line => ({ label: "", category: "Home energy", activity: "", factorKey: METHOD_FACTORS[0].key, dataClass: "D", source: "", excluded: false, reperformed: false });
const field = "w-full rounded-lg border border-pran-forest/15 bg-white px-3 py-2 text-[13px] text-pran-forest outline-none focus:border-pran-forest/45";

export function LedgerCalculator({ ledgerId, initialLines = [], initialPeriodStart = "", initialPeriodEnd = "" }: { ledgerId: string; initialLines?: Line[]; initialPeriodStart?: string; initialPeriodEnd?: string }) {
  const router = useRouter();
  const [lines, setLines] = useState<Line[]>(initialLines.length ? initialLines : [blank()]);
  const [periodStart, setPeriodStart] = useState(initialPeriodStart);
  const [periodEnd, setPeriodEnd] = useState(initialPeriodEnd);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const calculated = useMemo(() => lines.map((line) => {
    const factor = METHOD_FACTORS.find((item) => item.key === line.factorKey)!;
    const activity = Number(line.activity);
    const tco2e = line.activity === "" || !Number.isFinite(activity) || activity < 0 ? 0 : calculateActivity(activity, factor);
    const allowance = tco2e * METHOD_UNCERTAINTY_PCT[line.dataClass] / 100;
    return { factor, activity, tco2e, allowance };
  }), [lines]);
  const total = calculated.reduce((sum, item, index) => sum + (lines[index].excluded ? 0 : item.tco2e), 0);
  const allowance = calculated.reduce((sum, item, index) => sum + (lines[index].excluded ? 0 : item.allowance), 0);
  const hasMissing = lines.some((line) => !line.label.trim() || !line.category.trim() || !line.source.trim() || line.activity === "" || !Number.isFinite(Number(line.activity)) || Number(line.activity) < 0) || !isCompleteTwelveMonthPeriod(periodStart, periodEnd);

  function update(index: number, patch: Partial<Line>) {
    setLines((current) => current.map((line, i) => i === index ? { ...line, ...patch } : line));
  }

  async function save() {
    setSaving(true); setMessage("");
    try {
      const response = await fetch("/api/admin/ledger/calculate", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ledgerId, periodStart, periodEnd, lines: lines.map((line, i) => ({
          label: line.label, category: line.category, activity: Number(line.activity),
          unit: calculated[i].factor.unit.split("/")[1], factorKey: line.factorKey,
          dataClass: line.dataClass, source: line.source, excluded: line.excluded, reperformed: line.reperformed,
        })) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Save failed.");
      setMessage(`Saved draft. ${result.total.toFixed(3)} tCO₂e central total; ${result.coverageTonnes} whole tonnes including the stated allowance.`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The draft could not be saved.");
    } finally { setSaving(false); }
  }

  return (
    <section className="mt-6 rounded-xl border border-pran-forest/15 bg-pran-paper p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.15em] text-pran-forest/50">Private ledger calculator · Method v1.1 draft</p>
          <h2 className="mt-2 font-display text-2xl text-pran-forest">Build the activity ledger</h2>
          <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-pran-forest/65">Enter activity from documents or an explicitly cited manual source. Each row is activity × factor ÷ 1,000 (for kg factors), including externally documented kg CO₂e. Use allocated quantities. Confirm grid factors against the reporting year before use. Excluded rows stay visible and are not included in totals.</p>
        </div>
        <button type="button" onClick={() => setLines((rows) => [...rows, blank()])} className="rounded-lg border border-pran-forest/25 px-3 py-2 text-[12px] font-medium text-pran-forest hover:bg-white">Add line</button>
      </div>

      <div className="mt-5 space-y-3">
        {lines.map((line, index) => {
          const result = calculated[index];
          return (
            <div key={index} className="grid gap-3 rounded-lg border border-pran-forest/10 bg-white p-4 lg:grid-cols-12">
              <label className="lg:col-span-2"><span className="mb-1 block text-[11px] text-pran-forest/55">Line label</span><input className={field} value={line.label} onChange={(e) => update(index, { label: e.target.value })} placeholder="Electricity, main home" /></label>
              <label className="lg:col-span-2"><span className="mb-1 block text-[11px] text-pran-forest/55">Category</span><select className={field} value={line.category} onChange={(e) => update(index, { category: e.target.value })}>{["Home energy", "Vehicles", "Commercial flights", "Private aviation", "Hotels", "Food", "Refrigerants", "Other"].map((category) => <option key={category}>{category}</option>)}</select></label>
              <label className="lg:col-span-3"><span className="mb-1 block text-[11px] text-pran-forest/55">Factor · unit: {result.factor.unit.split("/")[1]}</span><select className={field} value={line.factorKey} onChange={(e) => update(index, { factorKey: e.target.value })}>{METHOD_FACTORS.map((factor) => <option key={factor.key} value={factor.key}>{factor.name} · {factor.value} {factor.unit}</option>)}</select></label>
              <label className="lg:col-span-1"><span className="mb-1 block text-[11px] text-pran-forest/55">Activity</span><input className={field} type="number" min="0" step="any" value={line.activity} onChange={(e) => update(index, { activity: e.target.value })} placeholder="0" /></label>
              <label className="lg:col-span-1"><span className="mb-1 block text-[11px] text-pran-forest/55">Data class</span><select className={field} value={line.dataClass} onChange={(e) => update(index, { dataClass: e.target.value as Line["dataClass"] })}>{(["A", "B", "C", "D"] as const).map((cls) => <option key={cls} value={cls}>{cls} · ±{METHOD_UNCERTAINTY_PCT[cls]}%</option>)}</select></label>
              <div className="lg:col-span-1"><span className="mb-1 block text-[11px] text-pran-forest/55">tCO₂e</span><p className="rounded-lg bg-pran-paper px-3 py-2 text-[13px] tabular-nums text-pran-forest">{result.tco2e.toFixed(3)}</p></div>
              <label className="lg:col-span-2"><span className="mb-1 block text-[11px] text-pran-forest/55">Evidence / source note</span><input className={field} value={line.source} onChange={(e) => update(index, { source: e.target.value })} placeholder="Bill date, file name, or interview ref" /></label>
              <label className="flex items-center gap-2 text-[11px] text-pran-forest/65 lg:col-span-5"><input type="checkbox" checked={line.excluded} onChange={(e) => update(index, { excluded: e.target.checked })} />Exclude from total and state the reason in the ledger exclusions.</label>
              <label className="flex items-center gap-2 text-[11px] text-pran-forest/65 lg:col-span-5"><input type="checkbox" checked={line.reperformed} onChange={(e) => update(index, { reperformed: e.target.checked })} />Reperformed this line from its source evidence.</label>
              <button type="button" onClick={() => setLines((rows) => rows.filter((_, i) => i !== index))} disabled={lines.length === 1} className="text-left text-[11px] text-red-700 disabled:opacity-30 lg:col-span-2">Remove line</button>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 rounded-lg border border-pran-forest/10 bg-white p-4 sm:grid-cols-2">
        <label><span className="mb-1 block text-[11px] text-pran-forest/55">Period start · first day of month</span><input className={field} type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} /></label>
        <label><span className="mb-1 block text-[11px] text-pran-forest/55">Period end · last day of the 12th month</span><input className={field} type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} /></label>
        <p className="text-[11px] text-pran-forest/55 sm:col-span-2">Use one continuous 12-month span made of complete calendar months. Confirm dates and any missing or partial-period data with the member before saving.</p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-white p-4"><p className="text-[10px] uppercase tracking-wider text-pran-forest/45">Central estimate</p><p className="mt-1 text-xl tabular-nums text-pran-forest">{total.toFixed(3)} tCO₂e</p></div>
        <div className="rounded-lg bg-white p-4"><p className="text-[10px] uppercase tracking-wider text-pran-forest/45">Conservative allowance</p><p className="mt-1 text-xl tabular-nums text-pran-forest">+{allowance.toFixed(3)} t</p></div>
        <div className="rounded-lg bg-white p-4"><p className="text-[10px] uppercase tracking-wider text-pran-forest/45">Whole-tonne coverage quantity</p><p className="mt-1 text-xl tabular-nums text-pran-forest">{Math.ceil(total + allowance)} t</p></div>
      </div>
      <p className="mt-3 text-[11.5px] leading-relaxed text-pran-forest/55">The allowance sums the selected class tolerances line by line. These are unvalidated working assumptions, not a confidence interval, audit opinion, or verified footprint. The PDF’s factor set is a founder-review draft; verify every factor and input before publishing. PRAN does not create credits.</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" disabled={saving || hasMissing} onClick={save} className="rounded-lg bg-pran-forest px-4 py-2.5 text-[12px] font-medium text-white disabled:opacity-40">{saving ? "Saving…" : "Save as draft"}</button>
        {hasMissing && <span className="text-[11px] text-pran-forest/50">Complete every row and choose twelve complete months before saving.</span>}
        {message && <span role="status" className="text-[12px] text-pran-forest/70">{message}</span>}
      </div>
    </section>
  );
}
