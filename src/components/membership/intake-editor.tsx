"use client";

import { useState } from "react";

import { ClassChip } from "@/components/membership/ui";

interface Question {
  question_code: string;
  section: string;
  prompt: string;
  value: string | null;
  data_class: string;
}

/**
 * The intake, saved on every field. Each answer posts on blur, so a closed
 * laptop loses nothing. The server refuses a write once PRAN has approved the
 * step, which is why `readOnly` is passed from the page rather than decided here.
 */
export function IntakeEditor({ questions, readOnly }: { questions: Question[]; readOnly: boolean }) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(questions.map((q) => [q.question_code, q.value ?? ""])),
  );
  const [state, setState] = useState<Record<string, "saving" | "saved" | "error">>({});

  const sections = Array.from(new Set(questions.map((q) => q.section)));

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

  return (
    <div className="space-y-5">
      {sections.map((section, i) => (
        <section key={section} className="rounded-card border border-pran-forest/12 bg-white p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-medium text-pran-forest">{section}</h2>
            <span className="font-mono text-[11px] text-pran-forest/40">
              {i + 1} of {sections.length}
            </span>
          </div>
          <div className="mt-4 space-y-5">
            {questions
              .filter((q) => q.section === section)
              .map((q) => (
                <div key={q.question_code}>
                  <div className="flex items-start justify-between gap-3">
                    <label
                      htmlFor={q.question_code}
                      className="text-[14px] leading-snug text-pran-forest/85"
                    >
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
                  {readOnly ? (
                    <p className="mt-2 rounded-lg bg-pran-cream px-3 py-2 text-[13.5px] leading-relaxed text-pran-forest/80">
                      {values[q.question_code] || <span className="text-pran-forest/40">Skipped. Becomes an assumption.</span>}
                    </p>
                  ) : (
                    <textarea
                      id={q.question_code}
                      value={values[q.question_code]}
                      rows={2}
                      onChange={(e) => setValues((v) => ({ ...v, [q.question_code]: e.target.value }))}
                      onBlur={(e) => void save(q.question_code, e.target.value)}
                      placeholder="Roughly is fine."
                      className="mt-2 w-full resize-y rounded-btn border border-pran-forest/20 bg-white px-3 py-2.5 text-[14px] leading-relaxed text-pran-forest placeholder:text-pran-forest/35 focus:border-pran-forest focus:outline-none focus:ring-1 focus:ring-pran-forest"
                    />
                  )}
                </div>
              ))}
          </div>
        </section>
      ))}
      {!readOnly && (
        <p className="text-[12.5px] leading-relaxed text-pran-forest/50">
          Every question can be skipped. A skipped question becomes an assumption in your footprint, with your name
          on it, rather than a blank.
        </p>
      )}
    </div>
  );
}
