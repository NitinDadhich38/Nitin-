import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { memberNo } from "@/lib/membership/format";
import { CONTACT_TEMPLATE } from "@/lib/membership/seed";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Contact", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ContactAdminPage({ params }: { params: Promise<{ no: string }> }) {
  const ctx = await getStaffContext();
  const member = await store.memberByNo(Number((await params).no));
  if (!member) notFound();
  const manager = await store.staffById(member.manager_id);
  const text = CONTACT_TEMPLATE(member.full_name.split(" ")[0], memberNo(member.member_no));

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`Contact, No. ${memberNo(member.member_no)}`}
      line="Assignment is explicit. A member always has a named primary, and the page says when there is no backup."
      rail={
        <RuleList
          items={[
            ["No API", "WhatsApp opens with the words filled in. A person presses send, and the send is logged by hand."],
            ["Consistent wording", "The template exists so the introduction reads the same every time, not so it can be automated."],
            ["Second person", "When the cohort passes five, this screen is where that person is added, not a new process."],
          ]}
        />
      }
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <SectionLabel>Primary</SectionLabel>
          <p className="mt-2 font-display text-xl text-pran-forest">{manager?.name ?? "—"}</p>
          <p className="mt-1 text-[13px] text-pran-forest/60">{manager?.email}</p>
          <p className="mt-4 text-[13px] text-pran-forest/60">
            Backup: {member.backup_manager_id ? member.backup_manager_id : "none named. The member page says so."}
          </p>
        </Panel>
        <Panel>
          <SectionLabel>The introduction, as it will be sent</SectionLabel>
          <p className="mt-2 rounded-lg bg-pran-cream px-3 py-2.5 text-[13px] leading-relaxed text-pran-forest/80">{text}</p>
          <a
            href={`https://wa.me/${member.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex h-10 items-center rounded-btn bg-pran-forest px-4 text-[13px] font-medium text-white hover:bg-pran-forest/90"
          >
            Open in WhatsApp
          </a>
          <p className="mt-2 text-[11.5px] text-pran-forest/45">Nothing is sent by the system. The send is logged by hand.</p>
        </Panel>
      </div>
    </AdminPage>
  );
}
