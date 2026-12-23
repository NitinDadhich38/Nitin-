import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, Pill, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date, dateTime } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { ActionForm } from "@/components/membership/action-form";
import { ledgerReviewErrors } from "@/lib/membership/ledger";

export const metadata: Metadata = { title: "Publish", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PublishPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getStaffContext();
  const ledger = await store.ledgerById((await params).id);
  if (!ledger) notFound();
  const checks = ledgerReviewErrors(ledger);
  const reviewerRecorded = Boolean(ledger.checked_by && ledger.checked_by !== "Not independently checked" && ledger.status === "in_review");
  const canPublish = checks.length === 0 && reviewerRecorded && ctx.staff.role === "owner" && ["draft", "in_review"].includes(ledger.status);

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`Publish, version ${ledger.version}`}
      line="After the owner signs the draft, send the estimate to the member for readback. It only becomes a published ledger after they confirm and PRAN approves the completed footprint step."
      meta={<Pill tone={ledger.status === "published" ? "good" : "wait"}>{ledger.status}</Pill>}
      rail={
        <RuleList
          items={[
            ["Member review first", "This sends a provisional estimate for member readback; the final published record waits for their response and PRAN approval."],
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
        <p className="mt-3 text-[12px] leading-relaxed text-pran-forest/55">The result is an internal estimate. The source method and factor transcriptions have not been independently reviewed; this staff sign-off does not change that status.</p>
        {canPublish ? (
          <ActionForm className="mt-5" endpoint="/api/admin/ledger/publish" payload={{ ledgerId: ledger.id }} label="Send estimate for member review" pendingLabel="Sending…" note="The member receives an email when production mail is configured." />
        ) : ctx.staff.role === "owner" && ["draft", "in_review"].includes(ledger.status) ? (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-[12px] leading-relaxed text-amber-900">This draft is not ready to publish. Complete the worksheet and owner sign-off first. {checks.join(" ")}</p>
        ) : null}
      </Panel>
    </AdminPage>
  );
}
