import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, Pill, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { ActionForm } from "@/components/membership/action-form";
import { ledgerReviewErrors } from "@/lib/membership/ledger";
import { isCompleteTwelveMonthPeriod } from "@/lib/membership/method-factors";

export const metadata: Metadata = { title: "Review", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getStaffContext();
  const ledger = await store.ledgerById((await params).id);
  if (!ledger) notFound();
  const member = await store.memberById(ledger.member_id);

  const provenance = ledger.lines.length > 0 && ledger.lines.every((l) => l.source_label && l.factor_key !== "unknown-factor");
  const largest = [...ledger.lines].sort((a, b) => b.tco2e - a.tco2e).slice(0, 3);
  const largestReperformed = largest.length > 0 && largest.every((line) => line.reperformed);
  const confirmed = ledger.assumptions.every((a) => a.status !== "open");
  const periodOk = isCompleteTwelveMonthPeriod(ledger.period_start ?? "", ledger.period_end ?? "");
  const differentReviewer = Boolean(ledger.checked_by && ledger.checked_by !== "Not independently checked" && ledger.checked_by !== ledger.prepared_by);
  const canRecordReview = ledger.status !== "published" && provenance && largestReperformed && confirmed && periodOk && !differentReviewer && ledger.lines.length > 0;
  const releaseErrors = ledgerReviewErrors(ledger);
  const checks = [
    ["Provenance and factor on every line", provenance, `${ledger.lines.length} lines with source notes and selected factors`],
    ["The three largest included lines re-performed", largestReperformed, largest.map((l) => `${l.label} (${l.tco2e.toFixed(1)} t)${l.reperformed ? " · checked" : " · not checked"}`).join(", ") || "No calculation lines"],
    ["Complete twelve-month reporting period", periodOk, `${date(ledger.period_start ?? null)} to ${date(ledger.period_end ?? null)}`],
    ["The member's assumptions confirmed", confirmed, confirmed ? "All confirmed" : "Waiting on the member"],
    ["Different second staff reviewer", differentReviewer, differentReviewer ? `Checked by ${ledger.checked_by}` : "A reviewer other than the preparer must record the review"],
  ] as const;

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`Review and sign-off, ${member?.full_name ?? "member"} v${ledger.version}`}
      line="Three checks before a member sees a number. Publishing is blocked, not discouraged."
      rail={
        <RuleList
          items={[
            ["Blocked, not warned", "If a check fails the publish button is disabled and the reason is named on the screen."],
            ["Two people", "The preparer cannot sign off their own work. The second staff user must review the largest lines and record the check."],
            ["Method status", "This internal check does not replace the external review of the method and factors. The member result remains labelled as an internal estimate."],
          ]}
        />
      }
    >
      <div className="space-y-3">
        {checks.map(([title, pass, detail]) => (
          <Panel key={title}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-pran-forest">{title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-pran-forest/60">{detail}</p>
              </div>
              <Pill tone={pass ? "good" : "stop"}>{pass ? "Pass" : "Fail"}</Pill>
            </div>
          </Panel>
        ))}
      </div>
      <Panel className="mt-5">
        <SectionLabel>Signature</SectionLabel>
        <p className="mt-2 text-[13px] text-pran-forest/75">
          Prepared by {ledger.prepared_by}. Checked by {ledger.checked_by}. Published {date(ledger.published_at)}.
        </p>
        <p className="mt-2 text-[12px] leading-relaxed text-pran-forest/50">
          {releaseErrors.length === 0 && differentReviewer ? "The draft passes the configured internal release checks. Publishing still identifies the method as not independently reviewed." : "This version cannot be published until the outstanding checks are completed."}
        </p>
        {canRecordReview && <ActionForm className="mt-4" endpoint="/api/admin/ledger/review" payload={{ ledgerId: ledger.id }} label="Record second-person review" pendingLabel="Recording…" />}
      </Panel>
    </AdminPage>
  );
}
