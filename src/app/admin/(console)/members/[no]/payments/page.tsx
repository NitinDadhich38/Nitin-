import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { ActionForm } from "@/components/membership/action-form";
import { Panel, Pill, RuleList, SectionLabel, Td, Th } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date, inr, memberNo } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Payments", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PaymentsPage({ params }: { params: Promise<{ no: string }> }) {
  const ctx = await getStaffContext();
  const member = await store.memberByNo(Number((await params).no));
  if (!member) notFound();
  const pays = await store.payments(member.id);

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`Payments, No. ${memberNo(member.member_no)}`}
      line="The reference is the record: amount, date and bank reference copied exactly, so a payment can be proved a year later."
      meta={<Pill tone="neutral">{pays.length} rows</Pill>}
      rail={
        <RuleList
          items={[
            ["Rows are immutable", "There is no edit. A correction is a reversing row with a reason, which is what an auditor expects."],
            ["No gateway", "No checkout, no webhook, no code path that creates a payment from a browser request."],
            ["The split is recorded", "Reserve and fee are stored here so the pool can always be checked against the money behind it."],
          ]}
        />
      }
    >
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse">
            <thead>
              <tr>
                <Th>Received</Th>
                <Th>Kind</Th>
                <Th>Reference</Th>
                <Th className="text-right">Amount</Th>
                <Th className="text-right">Reserve</Th>
                <Th className="text-right">Fee</Th>
                <Th>By</Th>
              </tr>
            </thead>
            <tbody>
              {pays.map((p) => (
                <tr key={p.id}>
                  <Td className="whitespace-nowrap">{date(p.received_on)}</Td>
                  <Td>{p.kind}</Td>
                  <Td className="font-mono text-[12px]">{p.reference}</Td>
                  <Td className="text-right tabular-nums">{inr(p.amount_inr)}</Td>
                  <Td className="text-right tabular-nums">{inr(p.reserve_portion)}</Td>
                  <Td className="text-right tabular-nums">{inr(p.fee_portion)}</Td>
                  <Td className="text-pran-forest/70">{p.recorded_by}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11.5px] text-pran-forest/45">
          Preview amounts. They are not a published fee, and no price appears on the member side.
        </p>
      </Panel>

      <Panel className="mt-5">
        <SectionLabel>Record a transfer by hand</SectionLabel>
        <p className="mt-1 text-[12.5px] leading-relaxed text-pran-forest/60">
          Read it from the bank statement. Reserve and fee have to add up to the amount, or the row is refused.
        </p>
        <div className="mt-3">
          <ActionForm
            endpoint="/api/admin/payment"
            payload={{ memberId: member.id }}
            label="Record the payment"
            fields={[
              { name: "amount", placeholder: "Amount received (₹)", type: "number", required: true },
              { name: "reserve", placeholder: "Reserve portion (₹)", type: "number", required: true },
              { name: "fee", placeholder: "Fee portion (₹)", type: "number", required: true },
              { name: "reference", placeholder: "Bank reference, copied exactly", required: true },
              { name: "receivedOn", placeholder: "Date received (YYYY-MM-DD)" },
            ]}
          />
        </div>
      </Panel>
    </AdminPage>
  );
}
