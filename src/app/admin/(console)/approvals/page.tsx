import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { ActionForm } from "@/components/membership/action-form";
import { Panel, Pill, RuleList, SectionLabel, Td, Th } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { dateTime, daysSince, memberNo } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { STAGE_META, type Stage } from "@/lib/membership/stages";

export const metadata: Metadata = { title: "Approvals", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * The gate, from the staff side. Nothing here can skip a stage: the list is
 * built from submissions that are waiting on the immediate next approval.
 */
export default async function ApprovalsPage() {
  const ctx = await getStaffContext();
  const pending = await store.pendingApprovals();

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/approvals"
      title="Approvals"
      line="Every stage a member has handed over, waiting for a person. Approving is what opens the member's next page; there is no other way to open it."
      meta={<Pill tone={pending.length ? "wait" : "good"}>{pending.length} waiting</Pill>}
      rail={
        <RuleList
          items={[
            ["No skipping", "Only the immediate next stage can be approved. A member cannot be moved two steps by any screen or request."],
            ["Only with a submission", "If the member has not sent the step, the approval is refused, not greyed out."],
            ["Recorded in full", "Who approved, when, and the note. The member's timeline shows that the step opened, never the internal note."],
            ["Not a rubber stamp", "The stage before it is the work: read the intake, check the documents, re-perform the largest lines."],
          ]}
        />
      }
    >
      {pending.length === 0 ? (
        <Panel>
          <p className="text-[14px] text-pran-forest/70">Nothing is waiting. Every member step has been approved or has not been sent yet.</p>
        </Panel>
      ) : (
        <div className="space-y-4">
          {pending.map((row) => {
            const from = STAGE_META[row.fromStage as Stage];
            const to = STAGE_META[row.toStage as Stage];
            const days = daysSince(row.submittedAt);
            return (
              <Panel key={row.member.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[11.5px] text-pran-forest/45">No. {memberNo(row.member.member_no)}</p>
                    <h2 className="mt-1 font-display text-xl font-medium text-pran-forest">{row.member.full_name}</h2>
                    <p className="mt-1 text-[13px] text-pran-forest/65">
                      Sent <strong className="font-medium text-pran-forest">{from.title.toLowerCase()}</strong> on{" "}
                      {dateTime(row.submittedAt)} ({days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"} ago`}).
                    </p>
                    {row.note && (
                      <p className="mt-2 max-w-[60ch] rounded-lg bg-pran-cream px-3 py-2 text-[13px] leading-relaxed text-pran-forest/75">
                        “{row.note}”
                      </p>
                    )}
                  </div>
                  <Pill tone="wait">Waiting on you</Pill>
                </div>

                <div className="mt-4 rounded-card border border-pran-forest/10 bg-pran-cream/50 p-4">
                  <SectionLabel>Approving opens</SectionLabel>
                  <p className="mt-1 text-[13.5px] text-pran-forest">
                    {to?.title} for {row.member.full_name.split(" ")[0]}
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-pran-forest/60">{to?.memberLine}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <ActionForm
                    endpoint="/api/admin/approve"
                    payload={{ memberId: row.member.id, toStage: row.toStage }}
                    label={`Approve and open the ${to?.title.toLowerCase()} step`}
                    fields={[{ name: "note", placeholder: "What you checked (kept on the record)" }]}
                    note="The note stays internal."
                  />
                  <Link
                    href={`/admin/members/${row.member.member_no}`}
                    className="text-[13px] font-medium text-pran-forest underline underline-offset-4"
                  >
                    Open the member first
                  </Link>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      <Panel className="mt-5">
        <SectionLabel>What approving does not do</SectionLabel>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse">
            <thead>
              <tr>
                <Th>It does not</Th>
                <Th>Because</Th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <Td>Publish a footprint</Td>
                <Td className="text-pran-forest/70">Publishing is its own event with its own checks, in the worksheet and review screens.</Td>
              </tr>
              <tr>
                <Td>Add a member to the pool</Td>
                <Td className="text-pran-forest/70">The pool takes published footprints whose assumptions are all confirmed.</Td>
              </tr>
              <tr>
                <Td>Issue a certificate</Td>
                <Td className="text-pran-forest/70">A certificate needs a passed three-record match after the March retirement.</Td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>
    </AdminPage>
  );
}
