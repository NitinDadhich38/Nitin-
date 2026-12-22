"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Panel, Pill, SectionLabel } from "@/components/membership/ui";
import { dateTime } from "@/lib/membership/format";
import { contactPrefLabel, planInterestLabel } from "@/lib/membership/requests";
import type { MemberRequest, MessageLogEntry } from "@/lib/membership/types";

interface RequestWithMeta {
  req: MemberRequest;
  convertedMemberNo: number | null;
  messages: MessageLogEntry[];
}

function waPhoneDigits(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function defaultCoordinationMessage(req: MemberRequest, refCode: string, statusPath: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const fullStatus = origin ? `${origin}${statusPath}` : statusPath;
  return [
    `Hello ${req.name}, this is Nitin from PRAN.`,
    `Your PRAN Membership request (${refCode}) has been accepted.`,
    `To start with the membership fee, let me know a good time to share the invoice / bank transfer details.`,
    `You can also view your request status anytime here: ${fullStatus}`,
  ].join("\n\n");
}

export function RequestsBoard({ items }: { items: RequestWithMeta[] }) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});

  async function decide(requestId: string, decision: "accepted" | "declined") {
    setBusyId(`${requestId}:${decision}`);
    setFeedback((f) => ({ ...f, [requestId]: { ok: true, text: "" } }));
    try {
      const res = await fetch("/api/admin/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, decision, note: notes[requestId] ?? "" }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setFeedback((f) => ({ ...f, [requestId]: { ok: false, text: data.error || "Could not record decision." } }));
        return;
      }
      setFeedback((f) => ({ ...f, [requestId]: { ok: true, text: data.message || "Recorded." } }));
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function coordinate(req: MemberRequest, channel: "whatsapp" | "email", message: string) {
    setBusyId(`${req.id}:${channel}`);
    try {
      const res = await fetch("/api/admin/coordinate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: req.id, channel, message }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setFeedback((f) => ({ ...f, [req.id]: { ok: false, text: data.error || "Could not send." } }));
        return;
      }
      setFeedback((f) => ({ ...f, [req.id]: { ok: true, text: data.message || "Logged." } }));
      if (channel === "whatsapp") {
        const digits = waPhoneDigits(req.phone || "");
        const url = digits
          ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
          : `https://wa.me/?text=${encodeURIComponent(message)}`;
        window.open(url, "_blank", "noopener,noreferrer");
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  const [query,search]=useState(""),[filter,choose]=useState("all"),[page,setPage]=useState(0);
  const matches=items.filter(({req,convertedMemberNo})=>(filter==="all"||(filter==="awaiting"?req.decision==="accepted"&&!convertedMemberNo:filter==="opened"?!!convertedMemberNo:req.decision===filter))&&[req.name,req.email,req.phone,req.city,"REQ-"+req.id.slice(-6)].join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  const current=Math.min(page,Math.max(0,Math.ceil(matches.length/20)-1));
  if (items.length === 0) {
    return (
      <Panel>
        <p className="text-[14px] text-pran-forest/70">No membership requests yet.</p>
      </Panel>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <input className="min-w-0 flex-1 rounded-lg border p-3" placeholder="Search applicants" aria-label="Search requests" value={query} onChange={e=>{search(e.target.value);setPage(0)}}/>
        <select className="rounded-lg border p-3" aria-label="Request stage" value={filter} onChange={e=>{choose(e.target.value);setPage(0)}}>
          <option value="all">All applications</option><option value="pending">Pending review</option><option value="awaiting">Awaiting bank confirmation</option><option value="opened">Account opened</option><option value="declined">Declined</option>
        </select>
        <span>{matches.length} results</span>
        {current>0&&<button onClick={()=>setPage(current-1)}>Previous</button>}
        {(current+1)*20<matches.length&&<button onClick={()=>setPage(current+1)}>Next</button>}
      </div>
      {matches.slice(current*20,current*20+20).map(({ req, convertedMemberNo, messages }) => {
        const hasReferral = Boolean(req.invited_by && req.invited_by.trim());
        const refCode = `REQ-${req.id.slice(-6).toUpperCase()}`;
        const statusPath = `/membership/request/status?token=${encodeURIComponent(req.status_token)}`;
        const messageText = drafts[req.id] ?? defaultCoordinationMessage(req, refCode, statusPath);
        const fb = feedback[req.id];

        return (
          <Panel
            key={req.id}
            className={
              req.decision === "pending" && hasReferral
                ? "border-pran-forest/35 shadow-[0_2px_8px_rgba(10,42,32,0.05)]"
                : undefined
            }
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11.5px] text-pran-forest/50">{refCode}</span>
                  {hasReferral ? (
                    <Pill tone="good">Referral priority · {req.invited_by}</Pill>
                  ) : null}
                  <Pill
                    tone={
                      req.decision === "accepted" ? "open" : req.decision === "declined" ? "stop" : "wait"
                    }
                  >
                    {req.decision === "accepted"
                      ? "Accepted"
                      : req.decision === "declined"
                        ? "Rejected"
                        : "Under review"}
                  </Pill>
                  {convertedMemberNo !== null && (
                    <Pill tone="good">Member {String(convertedMemberNo).padStart(3, "0")} active</Pill>
                  )}
                </div>

                <h2 className="mt-2 font-display text-xl font-medium text-pran-forest">{req.name}</h2>
                <p className="mt-1 text-[13px] text-pran-forest/70">
                  {req.email} · {req.phone || "No phone"} · {req.city ?? "No city"}
                </p>
                <p className="mt-1 text-[12.5px] text-pran-forest/55">
                  {planInterestLabel(req.plan_interest)} · {contactPrefLabel(req.contact_pref)}
                </p>
                {req.mail_state === "failed" && <p className="mt-1 text-[12px] text-rose-700">Confirmation email failed</p>}
              </div>

            </div>

            {req.note && (
              <p className="mt-3 rounded-lg bg-pran-cream px-3.5 py-2.5 text-[13px] leading-relaxed text-pran-forest/80">
                “{req.note}”
              </p>
            )}

            {req.decision === "pending" && (
              <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-pran-forest/10 pt-4">
                <input
                  type="text"
                  value={notes[req.id] ?? ""}
                  onChange={(e) => setNotes((n) => ({ ...n, [req.id]: e.target.value }))}
                  placeholder="Optional internal note"
                  className="h-10 min-w-[220px] flex-1 rounded-btn border border-pran-forest/20 bg-white px-3 text-[13px] text-pran-forest placeholder:text-pran-forest/35 focus:border-pran-forest focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => void decide(req.id, "accepted")}
                  className="h-10 rounded-btn bg-pran-forest px-4 text-[13px] font-medium text-white hover:bg-pran-forest/90 disabled:opacity-60"
                >
                  {busyId === `${req.id}:accepted` ? "Accepting…" : "Accept request"}
                </button>
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => void decide(req.id, "declined")}
                  className="h-10 rounded-btn border border-rose-300 bg-white px-4 text-[13px] font-medium text-rose-800 hover:bg-rose-50 disabled:opacity-60"
                >
                  {busyId === `${req.id}:declined` ? "Rejecting…" : "Reject"}
                </button>
              </div>
            )}

            {req.decision === "accepted" && convertedMemberNo === null && (
              <div className="mt-4 space-y-3 rounded-xl border border-pran-forest/15 bg-pran-cream/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <SectionLabel>Coordinate membership fee (manual payment)</SectionLabel>
                  <Link
                    href={`/admin/members/new?requestId=${encodeURIComponent(req.id)}`}
                    className="inline-flex h-9 items-center rounded-btn bg-pran-forest px-4 text-[12.5px] font-medium text-white hover:bg-pran-forest/90"
                  >
                    Record payment &amp; open member →
                  </Link>
                </div>

                <textarea
                  rows={4}
                  value={messageText}
                  onChange={(e) => setDrafts((d) => ({ ...d, [req.id]: e.target.value }))}
                  className="w-full rounded-btn border border-pran-forest/20 bg-white px-3 py-2.5 text-[13px] leading-relaxed text-pran-forest focus:border-pran-forest focus:outline-none"
                />

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => void coordinate(req, "whatsapp", messageText)}
                    className="h-9 rounded-btn border border-pran-forest/30 bg-white px-4 text-[12.5px] font-medium text-pran-forest hover:bg-pran-sand/50 disabled:opacity-60"
                  >
                    {busyId === `${req.id}:whatsapp` ? "Opening…" : "Open in WhatsApp"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => void coordinate(req, "email", messageText)}
                    className="h-9 rounded-btn border border-pran-forest/25 bg-white px-4 text-[12.5px] font-medium text-pran-forest hover:bg-pran-sand/50 disabled:opacity-60"
                  >
                    {busyId === `${req.id}:email` ? "Sending…" : "Send email"}
                  </button>
                  <span className="text-[11.5px] text-pran-forest/55">
                    Preferred: {contactPrefLabel(req.contact_pref)}
                  </span>
                </div>

                {messages.length > 0 && (
                  <div className="border-t border-pran-forest/10 pt-2.5">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-pran-forest/45">
                      Coordination log ({messages.length})
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[12px] text-pran-forest/70">
                      {messages.map((m) => (
                        <li key={m.id}>
                          <span className="font-medium uppercase">{m.channel}</span> · {dateTime(m.sent_at)} by{" "}
                          {m.sent_by}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {fb?.text && (
              <p className={`mt-2.5 text-[12.5px] ${fb.ok ? "text-emerald-900" : "text-rose-800"}`}>{fb.text}</p>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
