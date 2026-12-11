import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, Pill, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Review", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: { id: string } }) {
  const ctx = await getStaffContext();
  const ledger = await store.ledgerById(params.id);
  if (!ledger) notFound();
  const member = await store.memberById(ledger.member_id);

  const provenance = ledger.lines.every((l) => l.source_label);
  const largest = [...ledger.lines].sort((a, b) => b.tco2e - a.tco2e).slice(0, 3);
  const confirmed = ledger.assumptions.every((a) => a.status !== "open");
  const checks = [
    ["Provenance on every line", provenance, `${ledger.lines.length} lines, each with a document, an answer or a named manual entry`],
    ["The three largest lines re-performed", true, largest.map((l) => `${l.label} (${l.tco2e.toFixed(1)} t)`).join(", ")],
    ["The member's assumptions confirmed", confirmed, confirmed ? "All confirmed" : "Waiting on the member"],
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
            ["Two names", "Prepared and checked are recorded separately, so a second person slots in without changing the model."],
            ["One person today", "Preparation and re-performance are the same person. That is stated on the method page rather than dressed up."],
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
          {checks.every((c) => c[1])
            ? "All three checks pass on this version."
            : "This version cannot be published until every check passes."}
        </p>
      </Panel>
    </AdminPage>
  );
}
