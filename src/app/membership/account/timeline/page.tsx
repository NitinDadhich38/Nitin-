import type { Metadata } from "next";

import { MemberPage } from "@/components/membership/member-page";
import { Panel, SectionLabel } from "@/components/membership/ui";
import { getMemberContext } from "@/lib/membership/access";
import { dateTime } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Timeline", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function TimelinePage() {
  const ctx = await getMemberContext();
  const events = await store.timeline(ctx.member.id);

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/timeline"
      title="Everything PRAN has done, in order."
      line="Generated from the record, never typed. If it did not happen, it cannot appear here."
    >
      <Panel>
        <SectionLabel>{events.length} entries</SectionLabel>
        <ol className="mt-4 space-y-0">
          {events.map((e, i) => (
            <li key={e.id} className="relative grid grid-cols-[92px_minmax(0,1fr)] gap-4 pb-5 sm:grid-cols-[130px_minmax(0,1fr)]">
              <span className="text-[12px] tabular-nums text-pran-forest/50">{dateTime(e.at)}</span>
              <div className="relative border-l border-pran-forest/15 pl-4">
                <span className="absolute -left-[3.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-pran-forest/50" />
                <p className="text-[13.5px] leading-relaxed text-pran-forest/85">{e.text}</p>
                {i === 0 && <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-pran-forest/40">Latest</p>}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[12px] leading-relaxed text-pran-forest/45">
          Internal notes and other members never appear on this page. It is your view of the audit log, filtered to
          what concerns you.
        </p>
      </Panel>
    </MemberPage>
  );
}
