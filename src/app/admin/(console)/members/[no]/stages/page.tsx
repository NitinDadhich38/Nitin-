import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { ActionForm } from "@/components/membership/action-form";
import { Panel, Pill, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { dateTime, memberNo } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { STAGE_META, STAGE_ORDER, currentStage, nextStage, stageStatus } from "@/lib/membership/stages";

export const metadata: Metadata = { title: "Stage approvals", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function StagesPage({ params }: { params: Promise<{ no: string }> }) {
  const ctx = await getStaffContext();
  const member = await store.memberByNo(Number((await params).no));
  if (!member) notFound();
  const state = await store.stageState(member.id);
  const stage = currentStage(state.approvals);
  const to = nextStage(stage);
  const submitted = state.submissions.some((s) => s.stage === stage);

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`Stage approvals, No. ${memberNo(member.member_no)}`}
      line="The record of every gate: what the member sent, what was approved, by whom and when."
      rail={
        <RuleList
          items={[
            ["One way forward", "Each approval names the stage it opens. The database refuses a stage change with no approval row behind it."],
            ["Nothing backward", "A stage is not re-opened. A correction is a new version, and the old one stays visible."],
            ["The note is internal", "The member sees that the step opened. They never see your working note."],
          ]}
        />
      }
    >
      <Panel>
        <SectionLabel>Submissions</SectionLabel>
        <ul className="mt-3 space-y-2 text-[13.5px]">
          {state.submissions.map((s) => (
            <li key={s.id} className="flex flex-wrap justify-between gap-2 rounded-lg border border-pran-forest/10 px-3 py-2">
              <span className="text-pran-forest">{STAGE_META[s.stage].title}</span>
              <span className="text-pran-forest/55">sent {dateTime(s.submitted_at)}</span>
            </li>
          ))}
          {state.submissions.length === 0 && <li className="text-pran-forest/50">Nothing sent yet.</li>}
        </ul>
      </Panel>

      <Panel className="mt-5">
        <SectionLabel>Approvals</SectionLabel>
        <ul className="mt-3 space-y-2 text-[13.5px]">
          {state.approvals.map((a) => (
            <li key={a.id} className="rounded-lg border border-pran-forest/10 px-3 py-2">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-pran-forest">
                  {STAGE_META[a.from_stage].title} → {STAGE_META[a.to_stage].title}
                </span>
                <span className="text-pran-forest/55">{dateTime(a.approved_at)}</span>
              </div>
              <p className="mt-1 text-[12px] text-pran-forest/55">
                {a.approved_by}
                {a.note ? `: ${a.note}` : ""}
              </p>
            </li>
          ))}
          {state.approvals.length === 0 && <li className="text-pran-forest/50">Nothing approved yet.</li>}
        </ul>
      </Panel>

      <Panel className="mt-5">
        <SectionLabel>Now</SectionLabel>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {STAGE_ORDER.map((s) => {
            const status = stageStatus(s, stage, state.submissions, state.approvals);
            return (
              <Pill key={s} tone={status === "approved" ? "good" : status === "submitted" ? "wait" : status === "open" ? "open" : "neutral"}>
                {STAGE_META[s].title}: {status}
              </Pill>
            );
          })}
        </div>
        {submitted && to && (
          <div className="mt-4">
            <ActionForm
              endpoint="/api/admin/approve"
              payload={{ memberId: member.id, toStage: to }}
              label={`Approve and open the ${STAGE_META[to].title.toLowerCase()} step`}
              fields={[{ name: "note", placeholder: "What you checked" }]}
            />
          </div>
        )}
      </Panel>
    </AdminPage>
  );
}
