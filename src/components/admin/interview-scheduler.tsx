"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const field = "w-full rounded-lg border border-pran-forest/15 bg-white px-3 py-2 text-[12.5px] text-pran-forest outline-none focus:border-pran-forest/45";

export function InterviewScheduler({ memberId }: { memberId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/admin/interview/schedule", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          memberId, scheduledAt: form.get("scheduledAt"), duration: Number(form.get("duration")),
          mode: form.get("mode"), details: form.get("details"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Interview could not be scheduled.");
      setMessage(result.message); formElement.reset(); router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Interview could not be scheduled.");
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-lg border border-pran-forest/10 bg-pran-paper p-4">
      <p className="text-[12px] leading-relaxed text-pran-forest/65">Confirm one of the member’s preferred times and set the appointment. The system emails the member and adds the appointment to their timeline. Standard interview: 50 minutes; allow 60 for private aviation or event follow-up.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-[11px] text-pran-forest/55">Date and time (India)<input className={`${field} mt-1`} type="datetime-local" name="scheduledAt" required /></label>
        <label className="text-[11px] text-pran-forest/55">Length<select className={`${field} mt-1`} name="duration" defaultValue="50"><option value="50">50 minutes</option><option value="60">60 minutes</option></select></label>
        <label className="text-[11px] text-pran-forest/55">Format<select className={`${field} mt-1`} name="mode" defaultValue="video"><option value="video">Video call</option><option value="phone">Phone call</option><option value="in-person">In person</option></select></label>
        <label className="text-[11px] text-pran-forest/55">Meeting link, phone instructions or venue<input className={`${field} mt-1`} name="details" required maxLength={500} placeholder="Paste the link or meeting location" /></label>
      </div>
      <button type="submit" disabled={busy} className="rounded-lg bg-pran-forest px-3.5 py-2 text-[12px] font-medium text-white disabled:opacity-50">{busy ? "Scheduling…" : "Schedule and email member"}</button>
      {message && <p role="status" className="text-[12px] text-pran-forest/70">{message}</p>}
      {error && <p role="alert" className="text-[12px] text-red-700">{error}</p>}
    </form>
  );
}
