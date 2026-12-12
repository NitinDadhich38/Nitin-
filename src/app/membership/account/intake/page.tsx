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
  const [intake, manager] = await Promise.all([store.intake(ctx.member.id), store.staffById(ctx.member.manager_id)]);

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
      line="Five short parts, about fifteen minutes in total. Every question can be skipped, and every answer saves as you leave the field."
      meta={<Pill tone="neutral">{answered} answered</Pill>}
    >
      {submitted && (
        <Panel className="mb-5 border-amber-300 bg-amber-50">
          <SectionLabel className="text-amber-900/70">Done, thank you · With PRAN</SectionLabel>
          <p className="mt-2 text-[14px] leading-relaxed text-amber-900">
            Sent on {dateTime(ctx.submissions.find((s) => s.stage === "intake")?.submitted_at ?? null)}.{" "}
            {manager?.name ?? "Your PRAN contact"} will review these notes. If you are selected for the next step, PRAN will email you the document checklist and arrange the lifestyle interview after those files are checked. Nothing you wrote is lost.
          </p>
          {manager?.whatsapp && (
            <a
              href={`https://wa.me/${manager.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex h-9 items-center rounded-btn border border-amber-400/70 bg-white px-4 text-[12.5px] font-medium text-amber-950 hover:bg-amber-100"
            >
              Message {manager.name} on WhatsApp
            </a>
          )}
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
            Sending hands the step to PRAN. It does not lock the answers. PRAN reviews your request and, if selected, opens your documents step. The lifestyle interview follows document review.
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
