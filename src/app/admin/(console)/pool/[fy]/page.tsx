import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, Pill, RuleList, SectionLabel, Stat, Td, Th } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date, inr, memberNo, t } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "The pool", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PoolPage({ params }: { params: Promise<{ fy: string }> }) {
  const ctx = await getStaffContext();
  const view = await store.pool((await params).fy);

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/pool/FY2026-27"
      title={`The pool, ${(await params).fy}`}
      line="The total is the sum of published footprints, not a number someone adds up in a sheet."
      meta={<Pill tone="neutral">{view.status}</Pill>}
      rail={
        <RuleList
          items={[
            ["Computed, never typed", "A member cannot enter without a published footprint whose assumptions are all confirmed. The screen shows who is excluded and why."],
            ["Themes are totalled", "The split is what gets quoted, not the individual member."],
            ["Locking is one action with a date", `After ${date(view.cut_off)}, later joiners go to the next year, and the screen says so in advance.`],
            ["The reserve is checked here", "The total need is tested against the money set aside, at the price of the chosen portfolio plus a buffer."],
          ]}
        />
      }
    >
      <div className="grid gap-5 lg:grid-cols-3">
        <Panel><Stat label="Pool total" value={t(view.total_tco2e)} unit="t" hint={`${view.included.length} members in`} /></Panel>
        <Panel><Stat label="Reserve held" value={inr(view.reserve_inr)} hint="From recorded payments" /></Panel>
        <Panel><Stat label="Cut-off" value={date(view.cut_off)} hint="After this, the next year's pool" /></Panel>
      </div>

      <Panel className="mt-5">
        <SectionLabel>In the pool</SectionLabel>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse">
            <thead>
              <tr><Th>Member</Th><Th>Footprint</Th><Th className="text-right">Credits needed</Th><Th>Theme</Th></tr>
            </thead>
            <tbody>
              {view.included.map((row) => (
                <tr key={row.member.id}>
                  <Td>
                    <Link href={`/admin/members/${row.member.member_no}`} className="text-pran-forest underline underline-offset-4">{row.member.full_name}</Link>
                    <span className="block font-mono text-[11px] text-pran-forest/45">No. {memberNo(row.member.member_no)}</span>
                  </Td>
                  <Td className="tabular-nums">{t(row.ledger.total_tco2e)} t</Td>
                  <Td className="text-right tabular-nums">{t(row.tco2e)} t</Td>
                  <Td className="text-pran-forest/70">{row.theme}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel className="mt-5">
        <SectionLabel>Excluded, and why</SectionLabel>
        <ul className="mt-3 space-y-2 text-[13px]">
          {view.excluded.map((row) => (
            <li key={row.member.id} className="flex flex-wrap justify-between gap-2 rounded-lg border border-pran-forest/10 px-3 py-2">
              <span className="text-pran-forest">{row.member.full_name}</span>
              <span className="text-pran-forest/60">{row.reason}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[12.5px] leading-relaxed text-pran-forest/55">
          Next: <Link href={`/admin/pool/${(await params).fy}/quotes`} className="underline underline-offset-4">three quotes and the gate</Link>, then{" "}
          <Link href={`/admin/pool/${(await params).fy}/retirement`} className="underline underline-offset-4">purchase, retirement and serials</Link>.
        </p>
      </Panel>
    </AdminPage>
  );
}
