import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { ActionForm } from "@/components/membership/action-form";
import { StartLedgerButton } from "@/components/admin/start-ledger-button";
import { InterviewScheduler } from "@/components/admin/interview-scheduler";
import { Panel, Pill, RuleList, SectionLabel, Stat } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date, dateTime, inr, memberNo, t } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { STAGE_META, STAGE_ORDER, currentStage, nextStage, stageStatus } from "@/lib/membership/stages";

export const metadata: Metadata = { title: "Member", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function MemberAdminPage({ params }: { params: Promise<{ no: string }> }) {
  const ctx = await getStaffContext();
  const member = await store.memberByNo(Number((await params).no));
  if (!member) notFound();

  const [state, ledger, adminLedger, docs, pays, intakeRow] = await Promise.all([
    store.stageState(member.id),
    store.ledgerFor(member.id),
    store.adminLedgerFor(member.id),
    store.documents(member.id),
    store.payments(member.id),
    store.intake(member.id),
  ]);
  const stage = currentStage(state.approvals);
  const to = nextStage(stage);
  const submitted = state.submissions.some((s) => s.stage === stage);
  const canApprove = submitted && to;

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`${member.full_name}, No. ${memberNo(member.member_no)}`}
      line={`${member.plan_code === "one" ? "Plan one" : "Plan two"}, joined ${date(member.joined_on)}, ${member.city ?? "city not recorded"}. Recognition: ${member.recognition}.`}
      meta={<Pill tone={submitted ? "wait" : "neutral"}>{submitted ? "Waiting on you" : STAGE_META[stage].title}</Pill>}
      rail={
        <RuleList
          items={[
            ["No stage skipping", `Only ${to ? STAGE_META[to].title.toLowerCase() : "the next stage"} can be approved from here.`],
            ["Payment cannot be edited", "A correction is a reversing row, with a reason."],
            ["Recognition is theirs", "The member's choice is visible here and not editable by staff."],
          ]}
        />
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel>
          <SectionLabel>The four steps</SectionLabel>
          <ol className="mt-3 space-y-2">
            {STAGE_ORDER.map((s) => {
              const status = stageStatus(s, stage, state.submissions, state.approvals);
              const approval = state.approvals.find((a) => a.to_stage === s);
              const submission = state.submissions.find((x) => x.stage === s);
              return (
                <li key={s} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-pran-forest/10 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium text-pran-forest">{STAGE_META[s].title}</p>
                    <p className="text-[11.5px] text-pran-forest/50">
                      {approval
                        ? `Approved by ${approval.approved_by} on ${dateTime(approval.approved_at)}`
                        : submission
                          ? `Sent ${dateTime(submission.submitted_at)}`
                          : status === "open"
                            ? "Open with the member"
                            : "Not open yet"}
                    </p>
                  </div>
                  <Pill tone={status === "approved" ? "good" : status === "submitted" ? "wait" : status === "open" ? "open" : "neutral"}>
                    {status === "approved" ? "Approved" : status === "submitted" ? "With you" : status === "open" ? "Open" : "Locked"}
                  </Pill>
                </li>
              );
            })}
          </ol>

          {canApprove && to && (
            <div className="mt-5 rounded-card border border-amber-300 bg-amber-50 p-4">
              <p className="text-[13px] font-medium text-amber-900">
                Approve {STAGE_META[stage].title.toLowerCase()} to open {STAGE_META[to].title.toLowerCase()}
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-amber-900/80">
                Sent {dateTime(state.submissions.find((x) => x.stage === stage)?.submitted_at ?? null)}. This is the only
                action that opens the member&apos;s next page.
              </p>
              <div className="mt-3">
                <ActionForm
                  endpoint="/api/admin/approve"
                  payload={{ memberId: member.id, toStage: to }}
                  label={`Approve and open the ${STAGE_META[to].title.toLowerCase()} step`}
                  fields={[{ name: "note", placeholder: "What you checked (kept on the record)" }]}
                />
              </div>
            </div>
          )}
        </Panel>

        <div className="space-y-5">
          <Panel>
            <SectionLabel>At a glance</SectionLabel>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <Stat label="Footprint" value={ledger ? t(ledger.total_tco2e) : "—"} unit={ledger ? "t" : undefined} />
              <Stat label="Credits needed" value={ledger ? t(ledger.credit_need_tco2e) : "—"} unit={ledger ? "t" : undefined} />
              <Stat label="Received" value={inr(pays.reduce((s, p) => s + p.amount_inr, 0))} />
              <Stat label="Documents out" value={String(docs.filter((d) => d.status === "requested").length)} />
            </div>
          </Panel>
          <Panel>
            <SectionLabel>Screens</SectionLabel>
            <ul className="mt-2 space-y-1.5 text-[13px]">
              {[
                ["Payments", `/admin/members/${member.member_no}/payments`],
                ["Contact", `/admin/members/${member.member_no}/contact`],
                ["Intake answers", `/admin/members/${member.member_no}/intake`],
                ["Approvals", `/admin/members/${member.member_no}/stages`],
                ["Three-record match", `/admin/match/${member.member_no}`],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-pran-forest underline underline-offset-4">
                    {label}
                  </Link>
                </li>
              ))}
              {adminLedger && (
                <li>
                  <Link href={`/admin/ledgers/${adminLedger.id}/worksheet`} className="text-pran-forest underline underline-offset-4">
                    {adminLedger.status === "draft" ? `Continue calculation draft v${adminLedger.version}` : `Latest calculation worksheet v${adminLedger.version}`}
                  </Link>
                </li>
              )}
            </ul>
            {adminLedger?.status !== "draft" && <StartLedgerButton memberId={member.id} />}
            {intakeRow && (
              <p className="mt-3 text-[12px] text-pran-forest/50">
                Intake: {intakeRow.answers.filter((a) => a.value).length} of {intakeRow.answers.length} answered,{" "}
                {intakeRow.status}
              </p>
            )}
          </Panel>
          {state.submissions.some(s => s.stage === "intake") && adminLedger?.status !== "with_member" && adminLedger?.status !== "published" && (
            <Panel>
              <SectionLabel>Lifestyle interview</SectionLabel>
              <p className="mt-2 text-[12.5px] leading-relaxed text-pran-forest/65">The questionnaire is ready for review. Confirm a time from the member’s preferred slots, then the member receives an email and a timeline entry.</p>
              <InterviewScheduler memberId={member.id} />
            </Panel>
          )}
        </div>
      </div>
    </AdminPage>
  );
}
