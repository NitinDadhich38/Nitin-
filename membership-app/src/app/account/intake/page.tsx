"use client";

import { useEffect, useState } from "react";

import { Locked, MemberShell } from "@/components/shell";
import { ConfigNotice, ErrorNotice, Label, Panel, Pill } from "@/components/ui";
import { isConfigured } from "@/lib/config";
import { intake, myMember, saveAnswer, stageState, submitStage, type Answer, type MemberRow } from "@/lib/data";
import { canOpen, type Stage, type Submission } from "@/lib/gate";

export default function Intake() {
  const [member, setMember] = useState<MemberRow | null>(null);
  const [stage, setStage] = useState<Stage>("intake");
  const [subs, setSubs] = useState<Submission[]>([]);
  const [intakeId, setIntakeId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [status, setStatus] = useState<string>("draft");
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured()) return;
    (async () => {
      try {
        const m = await myMember();
        if (!m) {
          window.location.replace("/sign-in/");
          return;
        }
        const [st, intakeRow] = await Promise.all([stageState(m.id), intake()]);
        setMember(m);
        setStage(st.stage);
        setSubs(st.submissions);
        setIntakeId(intakeRow?.id ?? null);
        setAnswers(intakeRow?.answers ?? []);
        setStatus(intakeRow?.status ?? "draft");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    })();
  }, []);

  if (!isConfigured()) return <ConfigNotice />;
  if (error) return <ErrorNotice message={error} />;
  if (!member) return <p className="p-10 text-[13px] text-forest/60">Opening the intake…</p>;

  if (!canOpen("intake", stage)) {
    return (
      <MemberShell name={member.full_name} memberNo={member.member_no} stage={stage}>
        <Locked what="The intake" />
      </MemberShell>
    );
  }

  const readOnly = status === "submitted" || stage !== "intake";
  const submitted = subs.some((s) => s.stage === "intake");
  const sections = Array.from(new Set(answers.map((a) => a.section)));

  return (
    <MemberShell name={member.full_name} memberNo={member.member_no} stage={stage}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-forest/15 pb-4">
        <div>
          <Label>Intake</Label>
          <h1 className="mt-1.5 text-2xl font-medium tracking-tight">Tell us about your year.</h1>
          <p className="mt-1.5 max-w-[62ch] text-[13.5px] leading-relaxed text-forest/70">
            Nothing here is an exam: a rough number that is close beats a careful one that is wrong. Every answer saves
            as you leave the field.
          </p>
        </div>
        <Pill tone="neutral">{answers.filter((a) => a.value_text).length} answered</Pill>
      </header>

      {submitted && (
        <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          Sent to PRAN. It reads this before the interview, and the documents step opens when it is approved.
        </div>
      )}

      <div className="space-y-4">
        {sections.map((section) => (
          <Panel key={section}>
            <Label>{section}</Label>
            <div className="mt-3 space-y-4">
              {answers
                .filter((a) => a.section === section)
                .map((a) => (
                  <div key={a.question_code}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[13.5px] leading-snug text-forest/85">{a.prompt ?? a.question_code}</p>
                      <span className="shrink-0 text-[10.5px] text-forest/40">Class {a.data_class}</span>
                    </div>
                    {readOnly ? (
                      <p className="mt-1.5 rounded-lg bg-paper px-3 py-2 text-[13px] text-forest/80">
                        {a.value_text || "Skipped. Becomes an assumption."}
                      </p>
                    ) : (
                      <textarea
                        defaultValue={a.value_text ?? ""}
                        rows={2}
                        onBlur={(e) => {
                          if (!intakeId) return;
                          setSaved((s) => ({ ...s, [a.question_code]: "Saving…" }));
                          saveAnswer(intakeId, a.question_code, e.target.value)
                            .then(() => setSaved((s) => ({ ...s, [a.question_code]: "Saved" })))
                            .catch((err: unknown) => setSaved((s) => ({ ...s, [a.question_code]: err instanceof Error ? err.message : "Not saved" })));
                        }}
                        className="mt-1.5 w-full rounded-lg border border-forest/20 px-3 py-2 text-[13.5px]"
                        placeholder="Roughly is fine."
                      />
                    )}
                    {saved[a.question_code] && <p className="mt-1 text-[10.5px] text-forest/45">{saved[a.question_code]}</p>}
                  </div>
                ))}
            </div>
          </Panel>
        ))}
      </div>

      {!readOnly && (
        <Panel className="mt-4">
          <Label>Send it to PRAN</Label>
          <p className="mt-1.5 max-w-[62ch] text-[13px] leading-relaxed text-forest/70">
            Sending hands the step to PRAN. PRAN reads it, then holds the interview, and the documents step opens only
            after that approval.
          </p>
          <button
            onClick={() => {
              setNotice(null);
              submitStage(member.id, "intake")
                .then(() => {
                  setNotice("Sent. The next step opens when PRAN approves it.");
                  setStatus("submitted");
                })
                .catch((e: unknown) => setNotice(e instanceof Error ? e.message : "Could not send."));
            }}
            className="mt-3 h-10 rounded-lg bg-forest px-4 text-[13.5px] font-medium text-white"
          >
            Send the intake to PRAN
          </button>
          {notice && <p className="mt-2 text-[12.5px] text-forest/75">{notice}</p>}
        </Panel>
      )}
    </MemberShell>
  );
}
