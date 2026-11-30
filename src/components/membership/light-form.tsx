"use client";

import Link from "next/link";
import { useState } from "react";

import { lf } from "@/components/membership/light-styles";

type Props = {
  endpoint: string;
  submitLabel: string;
  done: { title: string; body: string };
  children: React.ReactNode;
  consentText?: string;
};

/** Shared submit, error and thank-you handling for the two membership forms. */
export function LightForm({ endpoint, submitLabel, done, children, consentText }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const payload: Record<string, unknown> = {};
    f.forEach((v, k) => {
      payload[k] = typeof v === "string" ? v.trim() : v;
    });
    payload.consent = f.get("consent") === "on";
    for (const k of Object.keys(payload)) if (payload[k] === "") payload[k] = null;
    payload.website_hp = f.get("website_hp") || "";
    setState("sending");
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Please check the details and try again.");
      setState("done");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setState("idle");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (state === "done") {
    return (
      <div className="rounded-[14px] border border-pran-forest/20 bg-white p-8 text-center" role="status">
        <p className="font-display text-2xl font-medium text-pran-forest">{done.title}</p>
        <p className="mx-auto mt-3 max-w-[46ch] text-pran-forest/75">{done.body}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 text-left">
      <div className="hidden" aria-hidden="true">
        <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" />
      </div>
      {children}
      <label className="flex items-start gap-3 text-sm leading-snug text-pran-forest/75">
        <input name="consent" type="checkbox" required className="mt-1 h-4 w-4 accent-pran-forest" />
        <span>
          {consentText || "I agree that PRAN may use these details to reply to this request, as described in the"}{" "}
          <Link href="/legal/privacy" className="underline underline-offset-2">
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      {error && (
        <p className="text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={state === "sending"} className={lf.button}>
        {state === "sending" ? "Sending..." : submitLabel}
      </button>
    </form>
  );
}
