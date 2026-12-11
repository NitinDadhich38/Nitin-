import type { Metadata } from "next";

import { ActionForm } from "@/components/membership/action-form";
import { MemberPage } from "@/components/membership/member-page";
import { Panel, Pill, SectionLabel } from "@/components/membership/ui";
import { getMemberContext } from "@/lib/membership/access";
import { memberNo } from "@/lib/membership/format";

export const metadata: Metadata = { title: "Your card", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const CARD_STATE: Record<string, string> = {
  not_ordered: "Not ordered yet",
  engraved: "Engraved",
  dispatched: "Dispatched",
  delivered: "Delivered",
};

export default async function CardPage() {
  const ctx = await getMemberContext();
  const no = memberNo(ctx.member.member_no);

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/card"
      title="Your card."
      line="A number issued in order of joining, with no title. The card says membership, not retirement: at the moment it is engraved, nothing has been retired."
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-panel border border-pran-forest/20 bg-pran-forest p-7 text-white shadow-lift">
          <p className="text-[11px] uppercase tracking-[0.24em] text-white/55">PRAN Membership</p>
          <p className="mt-10 font-display text-5xl font-medium tracking-tight">{no}</p>
          <p className="mt-2 text-[13px] text-white/70">{ctx.member.full_name}</p>
          <div className="mt-8 flex items-end justify-between border-t border-white/15 pt-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">Member since {ctx.member.joined_on.slice(0, 4)}</p>
            <p className="text-[11px] text-white/45">{CARD_STATE[ctx.member.card_state]}</p>
          </div>
        </div>

        <div className="space-y-5">
          <Panel>
            <SectionLabel>Recognition</SectionLabel>
            <p className="mt-2 text-[13.5px] leading-relaxed text-pran-forest/70">
              Private by default. If a register is ever published, your number appears; your name appears only if you
              choose it, and only after verification.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Pill tone={ctx.member.recognition === "public" ? "good" : "neutral"}>
                {ctx.member.recognition === "public" ? "Number and name" : "Number only"}
              </Pill>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <ActionForm
                endpoint="/api/membership/recognition"
                payload={{ value: "private" }}
                label="Number only"
                variant="quiet"
              />
              <ActionForm
                endpoint="/api/membership/recognition"
                payload={{ value: "public" }}
                label="Number and name"
                variant="quiet"
              />
            </div>
          </Panel>
          <Panel>
            <SectionLabel>The physical card</SectionLabel>
            <p className="mt-2 text-[13.5px] leading-relaxed text-pran-forest/70">
              Engraving, dispatch and delivery are tracked. A lost card is re-engraved once at no charge; the number
              does not change.
            </p>
          </Panel>
        </div>
      </div>
    </MemberPage>
  );
}
