import type { Metadata } from "next";

import { AdminPage } from "@/components/admin/admin-page";
import { EmptyState, Panel, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";

export const metadata: Metadata = { title: "Retirement", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function RetirementPage() {
  const ctx = await getStaffContext();
  return (
    <AdminPage
      ctx={ctx}
      active="/admin/pool/FY2026-27"
      title="Purchase, retirement and serials."
      line="A registry retires one batch, not one share per member. The certificate therefore carries the serial range and the allocation table."
      rail={
        <RuleList
          items={[
            ["Allocation runs once, in one order", "The sum is checked against the registry volume before anything is issued."],
            ["Rounding is shown", "Rounding down per member leaves headroom, and the half tonne difference is displayed, not hidden."],
            ["No re-run after a certificate", "A correction is a new allocation and a reissued certificate."],
            ["Nothing here before February", "Building it earlier would be building for a month that may change."],
          ]}
        />
      }
    >
      <EmptyState
        title="Nothing has been bought or retired"
        body="The pool is open and the retirement happens in March 2027. When it does, this screen records one purchase, one registry retirement with its serial range, and the allocation that splits it across members."
      />
      <Panel className="mt-5">
        <SectionLabel>What will be recorded</SectionLabel>
        <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-pran-forest/75">
          <li>The purchase: contract reference, volume, amount, FX rate and the supplier invoice.</li>
          <li>The retirement: registry, registry retirement ID, date, volume, serial range and the evidence document.</li>
          <li>The allocation: one row per member with tonnes and a serial sub-range, summing to the registry volume.</li>
        </ul>
      </Panel>
    </AdminPage>
  );
}
