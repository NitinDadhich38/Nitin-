import type { Metadata } from "next";

import { AdminPage } from "@/components/admin/admin-page";
import { EmptyState, Panel, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";

export const metadata: Metadata = { title: "Quotes", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const GATES = [
  ["Registry status", "The project is live and not on hold, with the registry page and the date it was checked."],
  ["Vintage", "The vintage is inside the window the pool allows."],
  ["Additional and not double counted", "The claim is not already retired or sold elsewhere."],
  ["CCP or equivalent label", "The label is recorded, or its absence is recorded."],
  ["Delivery and price", "Volume, price, delivery date and the supplier's own document."],
];

export default async function QuotesPage() {
  const ctx = await getStaffContext();
  return (
    <AdminPage
      ctx={ctx}
      active="/admin/pool/FY2026-27"
      title="Quotes and the quality gate."
      line="Three quotes, each carrying its gate checks with the document that proves it and the date it was checked. One failure removes the quote."
      rail={
        <RuleList
          items={[
            ["Gate checks are re-run before purchase", "A registry can change a project's status between quote and payment."],
            ["The cheapest usually fails", "The rejected quote stays on the screen on purpose."],
            ["Legacy renewable energy credits are excluded by rule", "Not by taste. The screen says why."],
            ["The blended price is what is tested", "Not the headline price of one project."],
          ]}
        />
      }
    >
      <EmptyState
        title="No quotes recorded yet"
        body="Nothing has been quoted, so nothing is shown. When three quotes arrive they appear here with their five gate checks, and the purchase cannot proceed until one passes every check."
      />
      <Panel className="mt-5">
        <SectionLabel>The five checks, recorded per quote</SectionLabel>
        <ol className="mt-3 space-y-2 text-[13px] leading-relaxed text-pran-forest/75">
          {GATES.map(([t, d], i) => (
            <li key={t}>
              <span className="font-medium text-pran-forest">{i + 1}. {t}.</span> {d}
            </li>
          ))}
        </ol>
      </Panel>
    </AdminPage>
  );
}
