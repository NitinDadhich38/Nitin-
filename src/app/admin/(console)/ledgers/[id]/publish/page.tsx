import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, Pill, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date, dateTime } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Publish", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PublishPage({ params }: { params: { id: string } }) {
  const ctx = await getStaffContext();
  const ledger = await store.ledgerById(params.id);
  if (!ledger) notFound();

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`Publish, version ${ledger.version}`}
      line="Publishing is an event: it makes the version visible, locks the factor set and records who did it."
      meta={<Pill tone={ledger.status === "published" ? "good" : "wait"}>{ledger.status}</Pill>}
      rail={
        <RuleList
          items={[
            ["Versions are immutable", "Version 1 stays visible after version 2 exists."],
            ["It adds nothing to the pool", "The pool takes published, confirmed footprints; publishing alone does not enter a member."],
            ["It creates no certificate", "That needs a passed three-record match after the retirement."],
            ["The five percent rule", "A change above it is a reissue, with the shortfall retired at PRAN's cost."],
          ]}
        />
      }
    >
      <Panel>
        <SectionLabel>This version</SectionLabel>
        <dl className="mt-3 space-y-2 text-[13.5px]">
          <div className="flex justify-between gap-3"><dt className="text-pran-forest/60">Status</dt><dd className="text-pran-forest">{ledger.status}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-pran-forest/60">Published</dt><dd className="text-pran-forest">{ledger.published_at ? dateTime(ledger.published_at) : "not published"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-pran-forest/60">By</dt><dd className="text-pran-forest">{ledger.published_by ?? "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-pran-forest/60">Content hash</dt><dd className="font-mono text-[12px] text-pran-forest/70">{ledger.content_hash}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-pran-forest/60">Method</dt><dd className="text-pran-forest">{ledger.method_version}</dd></div>
        </dl>
        <p className="mt-4 text-[12.5px] leading-relaxed text-pran-forest/60">
          A second version would show its diff against version {ledger.version} before publishing, so nobody publishes a
          change they did not intend. Changes above five percent reissue the footprint.
        </p>
        <p className="mt-2 text-[12px] text-pran-forest/45">Published {date(ledger.published_at)}. The diff view arrives with version 2.</p>
      </Panel>
    </AdminPage>
  );
}
