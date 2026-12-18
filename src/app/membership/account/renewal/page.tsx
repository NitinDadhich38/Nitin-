import type { Metadata } from "next";

import { ActionForm } from "@/components/membership/action-form";
import { MemberPage } from "@/components/membership/member-page";
import { Panel, SectionLabel, Stat } from "@/components/membership/ui";
import { getMemberContext } from "@/lib/membership/access";
import { STATE_COPY } from "@/lib/membership/copy";
import { PLAN_CAP_TCO2E } from "@/lib/membership/ledger";

export const metadata: Metadata = { title: "Renewal", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function RenewalPage() {
  const ctx = await getMemberContext();

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/renewal"
      title="Month eleven, and the next year."
      line={STATE_COPY.renewal.body}
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel>
          <SectionLabel>Asking about next year</SectionLabel>
          <p className="mt-2 text-[13.5px] leading-relaxed text-pran-forest/70">
            Pressing this records that you want to talk about next year. Your contact replies by hand, and the
            invoice follows the same way. Nothing renews on its own, and no card is stored anywhere.
          </p>
          <div className="mt-4">
            <ActionForm endpoint="/api/membership/renewal" label="Ask my contact about next year" />
          </div>
          <div className="mt-6 border-t border-pran-forest/10 pt-4">
            <p className="text-[12.5px] leading-relaxed text-pran-forest/60">
              <strong className="font-medium text-pran-forest">Late renewal.</strong> After the pool closes, a member
              joins the following year&apos;s pool. That is said here before it happens, not discovered afterwards.
            </p>
            <p className="mt-3 text-[12.5px] leading-relaxed text-pran-forest/60">
              <strong className="font-medium text-pran-forest">Leaving mid-year.</strong> The credit part stays in the
              pool. The rest is not yet decided, and it has to be in the Terms before the first renewal.
            </p>
          </div>
        </Panel>

        <Panel>
          <SectionLabel>The plans, as plans</SectionLabel>
          <div className="mt-3 space-y-4">
            <div className="rounded-card border border-pran-forest/12 p-4">
              <Stat label="Plan one" value={String(PLAN_CAP_TCO2E.one)} unit="t" hint="The cap your footprint is measured against" />
              <p className="mt-2 text-[12px] text-pran-forest/50">
                {ctx.member.plan_code === "one" ? "Your plan today" : "Not your plan"}
              </p>
            </div>
            <div className="rounded-card border border-pran-forest/12 p-4">
              <Stat label="Plan two" value={String(PLAN_CAP_TCO2E.two)} unit="t" hint="For a larger household or an event year" />
              <p className="mt-2 text-[12px] text-pran-forest/50">
                {ctx.member.plan_code === "two" ? "Your plan today" : "Not your plan"}
              </p>
            </div>
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-pran-forest/45">
            A change of plan is a conversation, not a checkout. There is no price on this page, because the fee is
            set by a person.
          </p>
        </Panel>
      </div>
    </MemberPage>
  );
}
