"use client";

import { useEffect } from "react";

export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error("admin:", error.message);
  }, [error]);

  return (
    <div className="mx-auto max-w-[62ch] px-5 py-16">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-pran-forest/55">Admin</p>
      <h1 className="mt-3 font-display text-2xl font-medium text-pran-forest">The record could not be reached.</h1>
      <p className="mt-3 text-[14px] leading-relaxed text-pran-forest/70">
        Nothing was written. This is shown instead of a screen that would look like a member with no history.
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
