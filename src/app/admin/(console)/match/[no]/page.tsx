import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, Pill, RuleList, SectionLabel, Td, Th } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { memberNo, t } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Three-record match", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function MatchPage({ params }: { params: Promise<{ no: string }> }) {
  const ctx = await getStaffContext();
  const member = await store.memberByNo(Number((await params).no));
  if (!member) notFound();
  const ledger = await store.ledgerFor(member.id);
  const certs = await store.certificates();
  const cert = certs.find((c) => c.member_id === member.id);

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`Three-record match, No. ${memberNo(member.member_no)}`}
      line="The check is arithmetic, not judgement. The certificate is never edited to fit: the wrong record is corrected at its source and the check re-run."
      meta={<Pill tone="wait">Not run</Pill>}
      rail={
        <RuleList
          items={[
            ["Invoice equals registry", "The volume bought equals the volume the registry retired."],
            ["Allocations sum to it", "Every member's share adds to the registry volume, checked before issue."],
            ["Range length equals tonnes", "Each serial range is as long as the tonnes it proves."],
            ["It runs every year", "Including the years when nothing looks wrong."],
          ]}
        />
      }
    >
      <Panel>
        <SectionLabel>The three records</SectionLabel>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse">
            <thead>
              <tr><Th>Record</Th><Th>State</Th><Th className="text-right">Volume</Th></tr>
            </thead>
            <tbody>
              <tr>
                <Td>Invoice</Td>
                <Td className="text-pran-forest/65">No purchase yet</Td>
                <Td className="text-right tabular-nums">—</Td>
              </tr>
              <tr>
                <Td>Registry retirement</Td>
                <Td className="text-pran-forest/65">Nothing retired</Td>
                <Td className="text-right tabular-nums">—</Td>
              </tr>
              <tr>
                <Td>Allocation</Td>
                <Td className="text-pran-forest/65">{cert ? "Certificate exists" : "Not run"}</Td>
                <Td className="text-right tabular-nums">{ledger ? `${t(ledger.credit_need_tco2e)} t needed` : "—"}</Td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-pran-forest/70">
          There is nothing to match yet: the pool is open and nothing has been bought. The check runs after the March
          retirement, and no certificate can exist before it passes.
        </p>
      </Panel>
    </AdminPage>
  );
}
