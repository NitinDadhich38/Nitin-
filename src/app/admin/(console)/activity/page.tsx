import type { Metadata } from "next";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, RuleList, SectionLabel, Td, Th } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { dateTime } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Activity", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ActivityPage() {
  const ctx = await getStaffContext();
  const rows = await store.activity();

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/activity"
      title="Everything that happened, newest first."
      line="Generated from writes. Nothing here is typed, so it cannot flatter."
      rail={
        <RuleList
          items={[
            ["It is the audit log, rendered", "The member timeline is a filtered view of the same rows."],
            ["It shows the gaps", "A document requested eight days ago with no chase is visible here, and that is the point."],
          ]}
        />
      }
    >
      <Panel>
        <SectionLabel>{rows.length} recent entries</SectionLabel>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Who</Th>
                <Th>What</Th>
                <Th>Detail</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <Td className="whitespace-nowrap text-pran-forest/60">{dateTime(r.at)}</Td>
                  <Td className="text-pran-forest">
                    {r.actor}
                    {r.member_no ? <span className="ml-1 font-mono text-[11px] text-pran-forest/45">#{String(r.member_no).padStart(3, "0")}</span> : null}
                  </Td>
                  <Td>{r.action}</Td>
                  <Td className="text-pran-forest/65">{r.detail}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </AdminPage>
  );
}
