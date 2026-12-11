import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, Pill, RuleList, Td, Th } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date, memberNo, t } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { STAGE_META, currentStage } from "@/lib/membership/stages";

export const metadata: Metadata = { title: "Members", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function MembersPage() {
  const ctx = await getStaffContext();
  const members = await store.listMembers();
  const rows = await Promise.all(
    members.map(async (m) => {
      const state = await store.stageState(m.id);
      const ledger = await store.ledgerFor(m.id);
      const docs = await store.documents(m.id);
      return {
        m,
        stage: currentStage(state.approvals),
        submitted: state.submissions.some((s) => s.stage === currentStage(state.approvals)),
        total: ledger?.total_tco2e ?? null,
        outstanding: docs.filter((d) => d.status === "requested").length,
      };
    }),
  );

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title="Members"
      line="If a member is not on this list, they have not paid, and nothing else in the system applies to them. Enquiries are not members."
      meta={<Pill tone="neutral">{rows.length} members</Pill>}
      rail={
        <RuleList
          items={[
            ["Status is derived", "It comes from a payment row, a submitted intake, a published footprint. Nobody picks it from a dropdown, which is why it can be trusted in a hurry."],
            ["One next action", "Each row names the one thing that moves that member forward."],
            ["Export is deliberate", "The first five will be run partly from a spreadsheet. Pretending otherwise would be vanity."],
          ]}
        />
      }
    >
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr>
                <Th>No.</Th>
                <Th>Member</Th>
                <Th>Stage</Th>
                <Th>Footprint</Th>
                <Th>Docs out</Th>
                <Th>Joined</Th>
                <Th>Next action</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ m, stage, submitted, total, outstanding }) => (
                <tr key={m.id}>
                  <Td className="font-mono text-[12px] text-pran-forest/60">{memberNo(m.member_no)}</Td>
                  <Td>
                    <Link href={`/admin/members/${m.member_no}`} className="font-medium text-pran-forest underline-offset-4 hover:underline">
                      {m.full_name}
                    </Link>
                    <span className="block text-[12px] text-pran-forest/50">{m.city ?? "—"}</span>
                  </Td>
                  <Td>
                    <Pill tone={submitted ? "wait" : "neutral"}>{STAGE_META[stage].title}</Pill>
                  </Td>
                  <Td className="whitespace-nowrap tabular-nums">{total ? `${t(total)} t` : "—"}</Td>
                  <Td className="tabular-nums">{outstanding || "—"}</Td>
                  <Td className="whitespace-nowrap text-pran-forest/70">{date(m.joined_on)}</Td>
                  <Td className="text-pran-forest/75">
                    {submitted ? `Approve ${STAGE_META[stage].title.toLowerCase()}` : `Waiting on the member: ${STAGE_META[stage].title.toLowerCase()}`}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </AdminPage>
  );
}
