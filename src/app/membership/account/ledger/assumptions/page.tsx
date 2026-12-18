import type { Metadata } from "next";

import { ActionForm } from "@/components/membership/action-form";
import { LedgerTabs } from "@/components/membership/ledger-tabs";
import { LockedStage } from "@/components/membership/locked-stage";
import { MemberPage } from "@/components/membership/member-page";
import { Panel, Pill, SectionLabel } from "@/components/membership/ui";
import { getMemberContext, guardStage } from "@/lib/membership/access";
import { dateTime } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Assumptions", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AssumptionsPage() {
  const ctx = await getMemberContext();
  const gate = guardStage(ctx, "footprint");
  if (!gate.ok) {
    return (
      <MemberPage ctx={ctx} active="/membership/account/ledger/assumptions" title="Assumptions">
        <LockedStage ctx={ctx} required="footprint" gateReason={gate.reason} />
      </MemberPage>
    );
  }
  const ledger = await store.ledgerFor(ctx.member.id);
  const editable = ctx.stage === "footprint";

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/ledger/assumptions"
      title="What we assumed, and what we left out."
      line="Three things to confirm, each with what changes if you answer otherwise. Corrections above five percent are reissued at PRAN's cost; smaller ones roll into next year."
    >
      <LedgerTabs active="/membership/account/ledger/assumptions" />

      {!ledger ? (
        <Panel>
          <p className="text-[14px] text-pran-forest/70">Your footprint has not been published yet.</p>
        </Panel>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            {ledger.assumptions.map((a) => (
              <Panel key={a.id}>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[14.5px] font-medium leading-snug text-pran-forest">{a.text}</p>
                  <Pill tone={a.status === "open" ? "wait" : "good"}>
                    {a.status === "open" ? "To confirm" : a.status === "confirmed" ? "Confirmed" : "Corrected"}
                  </Pill>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-pran-forest/65">{a.consequence}</p>
                {a.status !== "open" && (
                  <p className="mt-2 text-[12px] text-pran-forest/45">
                    {a.confirmed_by}, {dateTime(a.confirmed_at)}
                  </p>
                )}
                {a.status === "open" && editable && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <ActionForm
                      endpoint="/api/membership/assumption"
                      payload={{ id: a.id, action: "confirmed" }}
                      label="That is right"
                    />
                    <ActionForm
                      endpoint="/api/membership/assumption"
                      payload={{ id: a.id, action: "corrected" }}
                      label="Correct it"
                      variant="quiet"
                    />
                  </div>
                )}
              </Panel>
            ))}
          </div>

          <div className="space-y-5">
            <Panel>
              <SectionLabel>Left out, with reasons</SectionLabel>
              <ul className="mt-3 space-y-4">
                {ledger.exclusions.map((e) => (
                  <li key={e.id}>
                    <p className="text-[13.5px] font-medium text-pran-forest">{e.text}</p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-pran-forest/60">{e.reason}</p>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel>
              <SectionLabel>The boundary</SectionLabel>
              <p className="mt-2 text-[13px] leading-relaxed text-pran-forest/70">
                Whose account is this? The household&apos;s own travel, homes and events. A business&apos;s aircraft
                and cars are reported in the business&apos;s own footprint, and counting them here would count the
                same litres twice.
              </p>
            </Panel>
          </div>
        </div>
      )}
    </MemberPage>
  );
}
