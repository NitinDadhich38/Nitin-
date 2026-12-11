"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignInForm({
  demo,
  demoMemberEmail,
  demoStaffEmail,
}: {
  demo: boolean;
  demoMemberEmail: string;
  demoStaffEmail: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | "member" | "staff" | "email">(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  async function signIn(payload: { email: string; as?: "member" | "staff" }, which: "member" | "staff" | "email") {
    setBusy(which);
    setError(null);
    try {
      const res = await fetch("/api/membership/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; redirect?: string };
      if (!res.ok) {
        setError(data.error || "Could not sign in.");
        return;
      }
      if (data.redirect) router.push(data.redirect);
      else setSent("If that address belongs to a member, a link is on its way. The reply is the same either way.");
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email") ?? "");
          void signIn({ email }, "email");
        }}
        className="space-y-3"
      >
        <label className="block text-[13px] text-pran-forest/75" htmlFor="email">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="h-12 w-full rounded-btn border border-pran-forest/25 bg-white px-4 text-[15px] text-pran-forest placeholder:text-pran-forest/35 focus:border-pran-forest focus:outline-none focus:ring-1 focus:ring-pran-forest"
        />
        <button
          type="submit"
          disabled={busy !== null}
          className="h-12 w-full rounded-btn bg-pran-forest px-6 text-[15px] font-medium text-white hover:bg-pran-forest/90 disabled:opacity-60"
        >
          {busy === "email" ? "Sending…" : demo ? "Open the account" : "Send me a sign-in link"}
        </button>
        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[13px] leading-snug text-rose-800">
            {error}
          </p>
        )}
        {sent && (
          <p className="rounded-lg bg-pran-cream px-3 py-2 text-[13px] leading-snug text-pran-forest/75">{sent}</p>
        )}
      </form>

      {demo && (
        <div className="rounded-card border border-amber-300/70 bg-amber-50 p-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-amber-900/70">Local preview</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-amber-900">
            No email is sent in this build. Pick an identity to look at the pages.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void signIn({ email: demoMemberEmail, as: "member" }, "member")}
              disabled={busy !== null}
              className="h-10 rounded-btn border border-amber-400/70 bg-white px-4 text-[13px] font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60"
            >
              {busy === "member" ? "Opening…" : "Member 003 (composite)"}
            </button>
            <button
              type="button"
              onClick={() => void signIn({ email: demoStaffEmail, as: "staff" }, "staff")}
              disabled={busy !== null}
              className="h-10 rounded-btn border border-amber-400/70 bg-white px-4 text-[13px] font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60"
            >
              {busy === "staff" ? "Opening…" : "PRAN admin"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
