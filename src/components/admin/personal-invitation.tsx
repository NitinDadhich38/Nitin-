"use client";

import { siteOrigin } from "@/lib/site-url";
import { useState } from "react";
import { Logo } from "@/components/shared/logo";

export function PersonalInvitation({ sender }: { sender: string }) {
  const [name, setName] = useState("");
  const [context, setContext] = useState("");
  const [short, setShort] = useState(false);
  const [feedback, setFeedback] = useState("");
  const url = siteOrigin + "/membership/request";
  const greeting = name.trim() ? "Dear " + name.trim() + "," : "Hello,";
  const letter = [greeting, context.trim(), ...(short ? [
    "I’d like to invite you to PRAN. In a private conversation, we look at the homes, journeys and occasions that shape your household’s carbon footprint. We help you decide where to reduce emissions and explain how to support climate projects through carbon credits for the balance.",
    "Would you like to talk? You can reply here or request membership at " + url,
  ] : [
    "I’d like to invite you to join PRAN. A year of family visits, time between homes and celebrations is easy to remember. The emissions behind those moments are much harder to see.",
    "We start with a short questionnaire and a private conversation. Together we build an estimate for your household, explain where the numbers come from and identify changes worth making. You can question any assumption before the review is complete.",
    "For emissions that remain, PRAN coordinates a pooled purchase and retirement of carbon credits. Retirement takes credits out of circulation. We share the registry record and your allocation after that step is complete. Joining alone makes no claim of carbon neutrality.",
    "If this speaks to you, reply with a convenient time to talk or request membership at " + url + ". Applying is free. We confirm the fee privately before you decide.",
  ]), "Warm regards,\n" + sender + "\nPRAN Global"].filter(Boolean).join("\n\n");

  return (
    <details className="mb-6 rounded-card border border-pran-forest/20 bg-white p-5 text-pran-forest">
      <summary className="cursor-pointer font-medium">Write a personal invitation</summary>
      <div className="mt-5 grid gap-3 text-sm" onChange={() => setFeedback("")}>
        <label>Recipient name<input className="mt-1 block w-full rounded border p-3" maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Personal opening (optional)<input className="mt-1 block w-full rounded border p-3" placeholder="It was a pleasure speaking with you in Jaipur." maxLength={240} value={context} onChange={e => setContext(e.target.value)} /></label>
        <label><input type="checkbox" checked={short} onChange={e => setShort(e.target.checked)} /> Short WhatsApp version</label>
        <article className="rounded bg-pran-cream p-6"><Logo className="mb-5 h-14" /><p className="whitespace-pre-line break-words leading-relaxed">{letter}</p></article>
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className="rounded-btn bg-pran-forest px-4 py-3 text-white" onClick={async () => {
            try { await navigator.clipboard.writeText(letter); setFeedback("Copied"); }
            catch { setFeedback("Select the preview and copy it manually."); }
          }}>Copy letter</button>
          <a className="underline" href={"mailto:?subject=An%20invitation%20to%20PRAN&body=" + encodeURIComponent(letter)}>Open email draft</a>
          <a className="underline" target="_blank" rel="noreferrer" href={"https://wa.me/?text=" + encodeURIComponent(letter)}>Open WhatsApp</a>
          <span role="status">{feedback}</span>
        </div>
        <p>Choose the recipient and review the draft before sending. PRAN does not save these fields.</p>
      </div>
    </details>
  );
}
