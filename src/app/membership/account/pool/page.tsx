import type { Metadata } from "next";

import { LockedStage } from "@/components/membership/locked-stage";
import { MemberPage } from "@/components/membership/member-page";
import { Panel, Pill, SectionLabel, Stat } from "@/components/membership/ui";
import { getMemberContext, guardStage } from "@/lib/membership/access";
import { STATE_COPY } from "@/lib/membership/copy";
import { date, t } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Pool notes", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const THEME_LABEL: Record<string, string> = {
  removals: "Removals",
  community: "Community",
  balanced: "Balanced",
};

export default async function PoolPage() {
  const ctx = await getMemberContext();
  const gate = guardStage(ctx, "footprint");
  if (!gate.ok) {
    return (
      <MemberPage ctx={ctx} active="/membership/account/pool" title="Pool notes">
        <LockedStage ctx={ctx} required="footprint" gateReason={gate.reason} />
      </MemberPage>
    );
  }

  const [ledger, poolView, theme, note] = await Promise.all([
    store.ledgerFor(ctx.member.id),
    store.pool(ctx.member.fy_pool),
    store.themeFor(ctx.member.id),
    store.poolNote(ctx.member.fy_pool),
  ]);
  const mine = poolView.included.find((i) => i.member.id === ctx.member.id);

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/pool"
      title="The pool, this quarter."
      line={STATE_COPY.quarterlyNote.body}
      meta={note ? <Pill tone="neutral">{note.quarter}</Pill> : undefined}
    >
      <Panel>
        <div className="grid gap-6 sm:grid-cols-3">
          <Stat
            label="Your credits needed"
            value={ledger ? t(ledger.credit_need_tco2e) : "—"}
            unit="t"
            hint={mine ? "In the pool" : "Not in the pool yet"}
          />
          <Stat label="Your theme" value={THEME_LABEL[theme] ?? theme} hint="Changeable until the cut-off" />
          <Stat label="The pool so far" value={t(poolView.total_tco2e)} unit="t" hint="Sum of published footprints" />
        </div>
        <p className="mt-6 border-t border-pran-forest/10 pt-4 text-[13.5px] leading-relaxed text-pran-forest/70">
          {STATE_COPY.inPool.body}
        </p>
      </Panel>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel>
          <SectionLabel>Key dates</SectionLabel>
          <dl className="mt-3 space-y-3 text-[13.5px]">
            <div className="flex justify-between gap-3">
              <dt className="text-pran-forest/60">Pool closes</dt>
              <dd className="text-pran-forest">{date(poolView.cut_off)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-pran-forest/60">Retirement</dt>
              <dd className="text-pran-forest">March 2027</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-pran-forest/60">Next year&apos;s footprint</dt>
              <dd className="text-pran-forest">After the certificate</dd>
            </div>
          </dl>
          <p className="mt-4 text-[12.5px] leading-relaxed text-pran-forest/50">
            Joining after the cut-off puts a member in the following year&apos;s pool. The screen says so before the
            date, not after.
          </p>
        </Panel>
        <Panel>
          <SectionLabel>What the pool is</SectionLabel>
          <p className="mt-2 text-[13.5px] leading-relaxed text-pran-forest/70">
            Everyone&apos;s credits needed, added up, so the purchase can be made once for the cohort rather than
            member by member. Your share is fixed at the number on your published footprint, not at a later estimate.
          </p>
        </Panel>
      </div>
    </MemberPage>
  );
}
