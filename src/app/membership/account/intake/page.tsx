import type { Metadata } from "next";

import { ActionForm } from "@/components/membership/action-form";
import { IntakeEditor } from "@/components/membership/intake-editor";
import { LockedStage } from "@/components/membership/locked-stage";
import { MemberPage } from "@/components/membership/member-page";
import { Panel, Pill, SectionLabel } from "@/components/membership/ui";
import { getMemberContext, guardStage } from "@/lib/membership/access";
import { dateTime } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { isSubmitted } from "@/lib/membership/stages";

export const metadata: Metadata = { title: "Intake", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function IntakePage() {
  const ctx = await getMemberContext();
  const gate = guardStage(ctx, "intake");
  const intake = await store.intake(ctx.member.id);

  if (!gate.ok) {
    return (
      <MemberPage ctx={ctx} active="/membership/account/intake" title="Intake">
        <LockedStage ctx={ctx} required="intake" gateReason={gate.reason} />
      </MemberPage>
    );
  }

  const submitted = isSubmitted("intake", ctx.submissions);
  const readOnly = submitted || ctx.stage !== "intake";
  const answered = intake?.answers.filter((a) => a.value && a.value.trim()).length ?? 0;

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/intake"
      title="Tell us about your year."
      line="In pieces, over days, on any device. Nothing here is an exam: a rough number that is close beats a careful one that is wrong."
      meta={<Pill tone="neutral">{answered} answered</Pill>}
    >
      {submitted && (
        <Panel className="mb-5 border-amber-300 bg-amber-50">
          <SectionLabel className="text-amber-900/70">With PRAN</SectionLabel>
          <p className="mt-2 text-[14px] leading-relaxed text-amber-900">
            Sent on {dateTime(ctx.submissions.find((s) => s.stage === "intake")?.submitted_at ?? null)}. PRAN reads it
            before the interview, and the documents step opens when it is approved. Nothing you wrote is lost.
          </p>
        </Panel>
      )}

      {intake ? (
        <IntakeEditor
          readOnly={readOnly}
          questions={intake.answers.map((a) => ({
            question_code: a.question_code,
            section: a.section,
            prompt: a.prompt,
            value: a.value,
            data_class: a.data_class,
          }))}
        />
      ) : (
        <Panel>
          <p className="text-[14px] text-pran-forest/70">No intake has been created for this member yet.</p>
        </Panel>
      )}

      {!readOnly && (
        <Panel className="mt-5">
          <SectionLabel>Send it to PRAN</SectionLabel>
          <p className="mt-2 max-w-[62ch] text-[13.5px] leading-relaxed text-pran-forest/70">
            Sending hands the step to PRAN. It does not lock the answers: PRAN reads them, then holds a 45 minute
            interview, and the documents step opens only after that approval.
          </p>
          <div className="mt-4">
            <ActionForm
              endpoint="/api/membership/submit"
              payload={{ stage: "intake" }}
              label="Send the intake to PRAN"
              pendingLabel="Sending…"
            />
          </div>
        </Panel>
      )}
    </MemberPage>
  );
}
