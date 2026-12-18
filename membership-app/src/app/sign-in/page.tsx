"use client";

import Link from "next/link";
import { useState } from "react";

import { ConfigNotice } from "@/components/ui";
import { isConfigured } from "@/lib/config";
import { DEMO_MODE, sendMagicLink } from "@/lib/data";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  if (DEMO_MODE) {
    return (
      <div className="mx-auto max-w-[62ch] px-5 py-16">
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          <p className="font-medium">Demo: there is no sign-in.</p>
          <p className="mt-1">
            The demo opens the sample member directly. Use the buttons at the top of the page to switch between the
            member and admin views. Real sign-in sends a single-use email link and needs the database.
          </p>
        </div>
        <a href="/account/" className="mt-4 inline-flex h-10 items-center rounded-lg bg-forest px-4 text-[13.5px] font-medium text-white">
          Open the member view
        </a>
      </div>
    );
  }

  if (!isConfigured()) return <ConfigNotice />;

  return (
    <div className="mx-auto flex min-h-screen max-w-[980px] flex-col gap-10 px-5 py-14 lg:flex-row lg:gap-16 lg:py-24">
      <div className="lg:w-[46%]">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          PRAN
        </Link>
        <p className="mt-10 text-[10.5px] font-medium uppercase tracking-[0.18em] text-forest/55">Membership</p>
        <h1 className="mt-2 text-3xl font-medium tracking-tight">Sign in.</h1>
        <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-forest/75">
          No password anywhere. A single-use link goes to your email and expires in twenty minutes. Opening it on your
          phone signs that phone in, and does not sign out your laptop.
        </p>
        <p className="mt-6 max-w-[38ch] text-[12.5px] leading-relaxed text-forest/55">
          Lost access: write to your named contact. They reissue an invitation after checking who you are, and every
          reissue is recorded.
        </p>
      </div>
      <div className="lg:w-[54%]">
        <div className="rounded-2xl border border-forest/15 bg-white p-6 sm:p-8">
          {state === "sent" ? (
            <div>
              <p className="text-[15px] font-medium">Check your email.</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-forest/75">
                If that address belongs to a member, a link is on its way. The reply is the same either way, so this
                page cannot be used to find out who is in the cohort.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setState("sending");
                setError(null);
                sendMagicLink(email.trim())
                  .then(() => setState("sent"))
                  .catch((err: unknown) => {
                    setState("idle");
                    setError(err instanceof Error ? err.message : "Could not send the link.");
                  });
              }}
              className="space-y-3"
            >
              <label className="block text-[12.5px] text-forest/75" htmlFor="email">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-lg border border-forest/25 px-3 text-[14px]"
                placeholder="you@example.com"
              />
              <button
                type="submit"
                disabled={state === "sending"}
                className="h-11 w-full rounded-lg bg-forest px-5 text-[14px] font-medium text-white disabled:opacity-60"
              >
                {state === "sending" ? "Sending…" : "Send me a sign-in link"}
              </button>
              {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800">{error}</p>}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
