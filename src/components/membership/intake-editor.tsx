"use client";

import { ActionForm } from "./action-form";
import { useState } from "react";

import { ClassChip } from "@/components/membership/ui";
import { INTAKE_QUESTIONS } from "@/lib/membership/intake-questions";

interface Question {
  question_code: string;
  section: string;
  prompt: string;
  value: string | null;
  data_class: string;
}

const HINTS_BY_CODE = new Map(INTAKE_QUESTIONS.map((q) => [q.code, q.hint]));

/**
 * The pre-interview intake, shown one part at a time and saved per field.
 * Each answer posts on blur so a closed laptop loses nothing.
 */
export function IntakeEditor({ questions, readOnly }: { questions: Question[]; readOnly: boolean }) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(questions.map((q) => [q.question_code, q.value ?? ""])),
  );
  const [state, setState] = useState<Record<string, "saving" | "saved" | "error">>({});
  const sections = Array.from(new Set(questions.map((q) => q.section)));
  const [activeIndex, setActiveIndex] = useState(0);

  async function save(code: string, value: string) {
    if (readOnly) return;
    setState((s) => ({ ...s, [code]: "saving" }));
    try {
      const res = await fetch("/api/membership/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, value }),
      });
      setState((s) => ({ ...s, [code]: res.ok ? "saved" : "error" }));
    } catch {
      setState((s) => ({ ...s, [code]: "error" }));
    }
  }

  if (sections.length === 0) {
    return null;
  }

  const visibleSections = readOnly ? sections : [sections[Math.min(activeIndex, sections.length - 1)]];

  return (
    <div className="space-y-5">
      {!readOnly && (
        <div className="grid gap-2 sm:grid-cols-5">
          {sections.map((section, idx) => {
            const sectionQuestions = questions.filter((q) => q.section === section);
            const answeredCount = sectionQuestions.filter((q) => (values[q.question_code] ?? "").trim().length > 0).length;
            const isActive = idx === activeIndex;
            const shortTitle = section.replace(/^\d+\s*·\s*/, "");
            return (
              <button
                key={section}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={
                  "rounded-card border px-3 py-2.5 text-left transition-colors " +
                  (isActive
                    ? "border-pran-forest bg-pran-forest text-white"
                    : "border-pran-forest/15 bg-white text-pran-forest hover:border-pran-forest/35")
                }
              >
                <p className={"font-mono text-[10.5px] " + (isActive ? "text-white/70" : "text-pran-forest/45")}>
                  Part {idx + 1} of {sections.length}
                </p>
                <p className="mt-0.5 truncate text-[12.5px] font-medium">{shortTitle}</p>
                <p className={"mt-1 text-[11px] " + (isActive ? "text-white/80" : "text-pran-forest/55")}>
                  {answeredCount} of {sectionQuestions.length} answered
                </p>
              </button>
            );
          })}
        </div>
      )}

      {visibleSections.map((section) => {
        const sectionIdx = sections.indexOf(section);
        const sectionQuestions = questions.filter((q) => q.section === section);
        return (
          <section key={section} className="rounded-card border border-pran-forest/12 bg-white p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-medium text-pran-forest">{section}</h2>
                {!readOnly && (
                  <p className="mt-1 text-[12.5px] text-pran-forest/55">
                    Rough answers are fine. No documents or account numbers needed here.
                  </p>
                )}
              </div>
              <span className="shrink-0 font-mono text-[11px] text-pran-forest/40">
                {sectionIdx + 1} of {sections.length}
              </span>
            </div>

            <div className="mt-5 space-y-5">
              {sectionQuestions.map((q) => {
                const hint = HINTS_BY_CODE.get(q.question_code);
                return (
                  <div key={q.question_code}>
                    <div className="flex items-start justify-between gap-3">
                      <label htmlFor={q.question_code} className="text-[14px] leading-snug text-pran-forest/85">
                        {q.prompt}
                      </label>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <ClassChip value={q.data_class} />
                        {state[q.question_code] && (
                          <span
                            className={
                              "text-[11px] " +
                              (state[q.question_code] === "error" ? "text-rose-700" : "text-pran-forest/45")
                            }
                          >
                            {state[q.question_code] === "saving"
                              ? "Saving…"
                              : state[q.question_code] === "saved"
                                ? "Saved"
                                : "Not saved"}
                          </span>
                        )}
                      </span>
                    </div>
                    {hint && !readOnly && <p className="mt-1 text-[12px] text-pran-forest/50">{hint}</p>}
                    {readOnly ? (
                      <p className="mt-2 rounded-lg bg-pran-cream px-3 py-2 text-[13.5px] leading-relaxed text-pran-forest/80">
                        {values[q.question_code] || (
                          <span className="text-pran-forest/40">Skipped. Discuss at interview.</span>
                        )}
                      </p>
                    ) : (
                      <textarea
                        id={q.question_code}
                        value={values[q.question_code]}
                        rows={2}
                        maxLength={2000}
                        readOnly={state[q.question_code] === "saving"}
                        onChange={(e) => { const value = e.currentTarget.value; setValues((v) => ({ ...v, [q.question_code]: value })); }}
                        onBlur={(e) => void save(q.question_code, e.target.value)}
                        placeholder="Roughly is fine — leave blank to skip."
                        className="mt-2 w-full resize-y rounded-btn border border-pran-forest/20 bg-white px-3 py-2.5 text-[14px] leading-relaxed text-pran-forest placeholder:text-pran-forest/35 focus:border-pran-forest focus:outline-none focus:ring-1 focus:ring-pran-forest"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {!readOnly && sections.length > 1 && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-pran-forest/10 pt-4">
                <button
                  type="button"
                  disabled={sectionIdx === 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  className="h-10 rounded-btn border border-pran-forest/20 px-4 text-[13px] font-medium text-pran-forest hover:bg-pran-cream disabled:opacity-40"
                >
                  Previous part
                </button>
                <div className="flex items-center gap-2">
                  {sectionIdx < sections.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setActiveIndex((i) => Math.min(sections.length - 1, i + 1))}
                      className="h-10 rounded-btn bg-pran-forest px-5 text-[13px] font-medium text-white hover:bg-pran-forest/90"
                    >
                      Continue to part {sectionIdx + 2} →
                    </button>
                  ) : (
                    <span className="text-[12.5px] font-medium text-pran-forest/70">
                      Last part — send to PRAN below when ready.
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>
        );
      })}

      {!readOnly && (
        <div className="space-y-4 rounded-card bg-white p-5 text-sm text-pran-forest">
          <p>Answer at least one question. We can discuss the rest during your interview. Sending closes your draft for review.</p>
          {Object.values(state).includes("error") ? (
            <p role="alert">An answer did not save. Return to the field marked “Not saved” and leave it again to retry.</p>
          ) : Object.values(state).includes("saving") ? (
            <p role="status">Saving your answers…</p>
          ) : activeIndex === sections.length - 1 && Object.values(values).some(v => v.trim()) ? (
            <ActionForm endpoint="/api/membership/submit" payload={{ stage: "intake" }} label="Send questionnaire to PRAN" pendingLabel="Sending…" />
          ) : <p>Continue to the final part to submit.</p>}
        </div>
      )}
    </div>
  );
}
