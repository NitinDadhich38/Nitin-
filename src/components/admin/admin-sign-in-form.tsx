"use client";

import { useState } from "react";

export function AdminSignInForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(form: HTMLFormElement) {
    setBusy(true);
    setMessage(null);
    setError(null);
    const email = String(new FormData(form).get("email") ?? "").trim();
    try {
      const response = await fetch("/api/membership/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, as: "staff" }),
      });
      const body = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!response.ok) {
        setError(body.error || "Secure sign-in is unavailable right now. Try again later.");
        return;
      }
      setMessage(body.message || "If this address is eligible, a one-time sign-in link has been sent. Check your inbox.");
      form.reset();
    } catch {
      setError("Secure sign-in is unavailable right now. Try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit(event.currentTarget);
      }}
      className="space-y-3"
    >
      <label className="block text-[13px] text-pran-forest/75" htmlFor="staff-email">
        Staff email address
      </label>
      <input
        id="staff-email"
        name="email"
        type="email"
        required
        maxLength={254}
        autoComplete="email"
        placeholder="you@your-work-email.com"
        className="h-12 w-full rounded-btn border border-pran-forest/25 bg-white px-4 text-[15px] text-pran-forest placeholder:text-pran-forest/35 focus:border-pran-forest focus:outline-none focus:ring-1 focus:ring-pran-forest"
      />
      <button
        type="submit"
        disabled={busy}
        className="h-12 w-full rounded-btn bg-pran-forest px-6 text-[15px] font-medium text-white hover:bg-pran-forest/90 disabled:opacity-60"
      >
        {busy ? "Sending secure link…" : "Email me a sign-in link"}
      </button>
      {message && <p role="status" className="rounded-lg bg-pran-cream px-3 py-2 text-[13px] text-pran-forest/75">{message}</p>}
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[13px] text-rose-800">{error}</p>}
    </form>
  );
}
