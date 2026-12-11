"use client";

import { useEffect } from "react";

/**
 * The honest refusal. If Supabase is configured but unreachable, or the schema
 * has not been applied yet, the member sees this rather than an empty page that
 * looks like an account with nothing in it.
 */
export default function MembershipError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error("membership:", error.message);
  }, [error]);

  return (
    <div className="mx-auto max-w-[62ch] px-5 py-20">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-pran-forest/55">Membership</p>
      <h1 className="mt-3 font-display text-2xl font-medium text-pran-forest">
        The record could not be reached.
      </h1>
      <p className="mt-3 text-[14px] leading-relaxed text-pran-forest/70">
        Nothing has been changed. This screen appears instead of showing an empty account, because an account that
        looks empty and an account that cannot be read are different things.
      </p>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-pran-cream px-3 py-2 text-[12px] text-pran-forest/70">
        {error.message}
      </pre>
      <button
        onClick={reset}
        className="mt-6 h-11 rounded-btn bg-pran-forest px-5 text-[14px] font-medium text-white hover:bg-pran-forest/90"
      >
        Try again
      </button>
    </div>
  );
}
