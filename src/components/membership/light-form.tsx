"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { lf } from "@/components/membership/light-styles";
import {
  readRequestToken,
  RequestStatusCard,
  saveRequestToken,
} from "@/components/membership/request-status-card";
import type { PublicRequestStatus } from "@/lib/membership/types";

type Props = {
  endpoint: string;
  submitLabel: string;
  done: { title: string; body: string };
  children: React.ReactNode;
  consentText?: string;
};

/** Shared submit, error and live-status persistence for the membership request form. */
export function LightForm({ endpoint, submitLabel, done, children, consentText }: Props) {
  const [state, setState] = useState<"checking" | "idle" | "sending" | "done">("checking");
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ refCode?: string; statusUrl?: string } | null>(null);
  const [savedRequest, setSavedRequest] = useState<{ req: PublicRequestStatus; statusUrl: string } | null>(null);

  useEffect(() => {
    const token = readRequestToken();
    if (!token) {
      setState("idle");
      return;
    }
    let cancelled = false;
    fetch(`/api/membership-request/status?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { request?: PublicRequestStatus } | null) => {
        if (cancelled) return;
        if (data?.request) {
          setSavedRequest({
            req: data.request,
            statusUrl: `/membership/request/status?token=${encodeURIComponent(token)}`,
          });
        }
        setState("idle");
      })
      .catch(() => {
        if (!cancelled) setState("idle");
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
      if (data.statusToken) {
        saveRequestToken(String(data.statusToken));
      }
      setReceipt({ refCode: data.refCode, statusUrl: data.statusUrl });
      setState("done");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setState("idle");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (state === "checking") {
    return (
      <div className="rounded-[14px] border border-pran-forest/15 bg-white p-7 text-sm text-pran-forest/60">
        Checking request status…
      </div>
    );
  }

  if (savedRequest) {
    return (
      <RequestStatusCard
        req={savedRequest.req}
        statusUrl={savedRequest.statusUrl}
        variant="light"
        onReset={() => setSavedRequest(null)}
      />
    );
  }

  if (state === "done") {
    return (
      <div className="rounded-[14px] border border-pran-forest/20 bg-white p-4 sm:p-8 text-center" role="status">
        <p className="font-display text-2xl font-medium text-pran-forest">{done.title}</p>
        <p className="mx-auto mt-3 max-w-[46ch] text-pran-forest/75">{done.body}</p>
        {receipt?.refCode && (
          <p className="mt-4 font-mono text-xs uppercase tracking-[0.16em] text-pran-forest/55">
            Reference: {receipt.refCode}
          </p>
        )}
        {receipt?.statusUrl && (
          <div className="mt-6 flex flex-col items-center gap-2">
            <Link
              href={receipt.statusUrl}
              className="inline-flex h-11 items-center justify-center rounded-btn bg-pran-forest px-6 text-sm font-medium text-white transition-colors hover:bg-pran-forest/90"
            >
              Check request status
            </Link>
            <p className="text-xs text-pran-forest/50">
              Refreshing or returning to this page will continue showing your live request status.
            </p>
          </div>
        )}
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
        <input name="consent" type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 sm:mt-1 sm:h-4 sm:w-4 accent-pran-forest" />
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
      <button type="submit" disabled={state === "sending"} className={lf.button + " max-sm:w-full max-sm:px-3"}>
        {state === "sending" ? "Sending..." : submitLabel}
      </button>
    </form>
  );
}
