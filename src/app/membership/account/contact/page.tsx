import type { Metadata } from "next";

import { MemberPage } from "@/components/membership/member-page";
import { Panel, SectionLabel } from "@/components/membership/ui";
import { getMemberContext } from "@/lib/membership/access";
import { CONTACT_COPY } from "@/lib/membership/copy";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Your contact", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const ctx = await getMemberContext();
  const manager = await store.staffById(ctx.member.manager_id);
  const backup = ctx.member.backup_manager_id ? await store.staffById(ctx.member.backup_manager_id) : null;

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/contact"
      title="Your contact."
      line="One person, one number, one promise. WhatsApp is a button here, not an integration: nothing is sent to you by the system."
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel>
          <SectionLabel>Named contact</SectionLabel>
          <p className="mt-2 font-display text-2xl font-medium text-pran-forest">{manager?.name ?? "—"}</p>
          <p className="mt-1 text-[13.5px] text-pran-forest/65">{CONTACT_COPY.promise}</p>
          <a
            href={`https://wa.me/${manager?.whatsapp ?? ""}`}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex h-11 items-center rounded-btn bg-pran-forest px-5 text-[14px] font-medium text-white hover:bg-pran-forest/90"
          >
            Open WhatsApp
          </a>
          <div className="mt-6 border-t border-pran-forest/10 pt-4">
            <p className="text-[12px] uppercase tracking-[0.14em] text-pran-forest/45">Backup</p>
            <p className="mt-1 text-[13.5px] text-pran-forest/75">
              {backup ? backup.name : CONTACT_COPY.noBackup}
            </p>
          </div>
        </Panel>

        <Panel>
          <SectionLabel>Who to ask</SectionLabel>
          <dl className="mt-3 space-y-4">
            {CONTACT_COPY.whoToAsk.map(([q, a]) => (
              <div key={q}>
                <dt className="text-[13.5px] font-medium text-pran-forest">{q}</dt>
                <dd className="mt-0.5 text-[13px] leading-relaxed text-pran-forest/65">{a}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </MemberPage>
  );
}
