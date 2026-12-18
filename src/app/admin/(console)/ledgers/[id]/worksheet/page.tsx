import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { ClassChip, Panel, Pill, RuleList, Td, Th } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date, t } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { FACTORS } from "@/lib/membership/seed";
import { METHOD_FACTORS } from "@/lib/membership/method-factors";
import { LedgerCalculator } from "@/components/admin/ledger-calculator";

export const metadata: Metadata = { title: "Worksheet", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function WorksheetPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getStaffContext();
  const ledger = await store.ledgerById((await params).id);
  if (!ledger) notFound();
  const member = await store.memberById(ledger.member_id);

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`Worksheet, ${member?.full_name ?? "member"} v${ledger.version}`}
      line="This is the actual product. The member's page is a rendering of this table."
      meta={<Pill tone="good">{ledger.status}</Pill>}
      rail={
        <RuleList
          items={[
            ["Factors lock on publish", "A new factor set makes a new version. It never edits an old one."],
            ["Recalculation is off while the member confirms", "Changing a number under a confirmation is how trust dies."],
            ["The allowance is in the open", ledger.method_version.startsWith("PRAN Personal Footprint Method v1.1") ? "Line tolerances are added conservatively; class tolerances are unvalidated working assumptions." : "This historical v1 ledger retains its original half-RSS margin."],
            ["No line without provenance", "A line needs a document, an intake answer or a manual entry with a name."],
          ]}
        />
      }
    >
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse">
            <thead>
              <tr>
                <Th>Line</Th>
                <Th>Activity</Th>
                <Th>Factor</Th>
                <Th className="text-right">tCO₂e</Th>
                <Th className="text-center">Class</Th>
                <Th>Provenance</Th>
              </tr>
            </thead>
            <tbody>
              {ledger.lines.map((l) => {
                const f = METHOD_FACTORS.find((x) => x.key === l.factor_key) ?? FACTORS.find((x) => x.key === l.factor_key);
                return (
                  <tr key={l.id}>
                    <Td className="text-pran-forest">{l.label}</Td>
                    <Td className="whitespace-nowrap tabular-nums">{l.activity_value.toLocaleString("en-IN")} {l.activity_unit}</Td>
                    <Td className="text-[12.5px] text-pran-forest/70">{f ? `${f.value} ${f.unit} · ${f.edition}` : l.factor_key}</Td>
                    <Td className="text-right tabular-nums">{l.tco2e.toFixed(3)}</Td>
                    <Td className="text-center"><ClassChip value={l.data_class} /></Td>
                    <Td className="text-[12px] text-pran-forest/60">{l.source_kind}: {l.source_label}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div><p className="text-[11px] uppercase tracking-[0.14em] text-pran-forest/45">Total</p><p className="text-[15px] tabular-nums text-pran-forest">{t(ledger.total_tco2e)} t</p></div>
          <div><p className="text-[11px] uppercase tracking-[0.14em] text-pran-forest/45">Margin</p><p className="text-[15px] tabular-nums text-pran-forest">± {t(ledger.margin_tco2e)} t</p></div>
          <div><p className="text-[11px] uppercase tracking-[0.14em] text-pran-forest/45">Credits needed</p><p className="text-[15px] tabular-nums text-pran-forest">{t(ledger.credit_need_tco2e)} t</p></div>
        </div>
        <p className="mt-3 text-[11.5px] text-pran-forest/45">
          Reporting period {date(ledger.period_start ?? null)} to {date(ledger.period_end ?? null)}. Prepared by {ledger.prepared_by}, checked by {ledger.checked_by}, published {date(ledger.published_at)}.
        </p>
      </Panel>
      {ledger.status === "draft" || ledger.status === "in_review" ? (
        <LedgerCalculator
          ledgerId={ledger.id}
          initialPeriodStart={ledger.period_start ?? ""}
          initialPeriodEnd={ledger.period_end ?? ""}
          initialLines={ledger.lines.every((line) => METHOD_FACTORS.some((factor) => factor.key === line.factor_key))
            ? ledger.lines.map((line) => ({ label: line.label, category: line.category, activity: String(line.activity_value), factorKey: line.factor_key, dataClass: line.data_class, source: line.source_label, excluded: line.is_excluded, reperformed: Boolean(line.reperformed) }))
            : []}
        />
      ) : (
        <Panel className="mt-5">
          <p className="text-[13px] leading-relaxed text-pran-forest/65">This version is published and immutable. Start a new version from the member record to calculate a correction.</p>
        </Panel>
      )}
    </AdminPage>
  );
}
