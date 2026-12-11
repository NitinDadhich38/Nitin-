"use client";

import { useEffect, useState } from "react";

import { Locked, MemberShell } from "@/components/shell";
import { ConfigNotice, ErrorNotice, Label, Panel, Pill } from "@/components/ui";
import { isConfigured } from "@/lib/config";
import { documents, markUnavailable, myMember, stageState, submitStage, type DocumentRow, type MemberRow } from "@/lib/data";
import { date } from "@/lib/format";
import { canOpen, type Stage, type Submission } from "@/lib/gate";

const PILL: Record<string, { tone: "good" | "wait" | "stop" | "neutral"; label: string }> = {
  verified: { tone: "good", label: "Checked" },
  received: { tone: "wait", label: "Received, being checked" },
  requested: { tone: "neutral", label: "Requested" },
  rejected: { tone: "stop", label: "Sent back" },
  not_available: { tone: "wait", label: "Unavailable, stated" },
};

export default function Documents() {
  const [member, setMember] = useState<MemberRow | null>(null);
  const [stage, setStage] = useState<Stage>("intake");
  const [subs, setSubs] = useState<Submission[]>([]);
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured()) return;
    (async () => {
      try {
        const m = await myMember();
        if (!m) {
          window.location.replace("/sign-in/");
          return;
        }
        const [st, rows] = await Promise.all([stageState(m.id), documents()]);
        setMember(m);
        setStage(st.stage);
        setSubs(st.submissions);
        setDocs(rows);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    })();
  }, []);

  if (!isConfigured()) return <ConfigNotice />;
  if (error) return <ErrorNotice message={error} />;
  if (!member) return <p className="p-10 text-[13px] text-forest/60">Opening your documents…</p>;
  if (!canOpen("documents", stage)) {
    return (
      <MemberShell name={member.full_name} memberNo={member.member_no} stage={stage}>
        <Locked what="Your documents" />
      </MemberShell>
    );
  }

  const submitted = subs.some((s) => s.stage === "documents");
  const outstanding = docs.filter((d) => d.status === "requested" || d.status === "rejected");
  const readOnly = submitted || stage !== "documents";

  return (
    <MemberShell name={member.full_name} memberNo={member.member_no} stage={stage}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-forest/15 pb-4">
        <div>
          <Label>Documents</Label>
          <h1 className="mt-1.5 text-2xl font-medium tracking-tight">The documents PRAN asked for.</h1>
          <p className="mt-1.5 max-w-[62ch] text-[13.5px] leading-relaxed text-forest/70">
            Only what was asked for, each with the period it covers. If a document cannot be found, say so and it
            becomes a stated limitation instead of a guess.
          </p>
        </div>
        <Pill tone={outstanding.length ? "wait" : "good"}>{outstanding.length ? `${outstanding.length} outstanding` : "All in"}</Pill>
      </header>

      <Panel>
        <ul className="divide-y divide-forest/10">
          {docs.map((d) => {
            const pill = PILL[d.status] ?? PILL.requested;
            return (
              <li key={d.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium">{d.label}</p>
                  <p className="text-[11.5px] text-forest/55">
                    {d.period ?? "—"} · due {date(d.due_at)} · asked {d.chases} time{d.chases === 1 ? "" : "s"}
                  </p>
                  {d.note && <p className="mt-1 text-[11.5px] text-forest/50">{d.note}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Pill tone={pill.tone}>{pill.label}</Pill>
                  {!readOnly && (d.status === "requested" || d.status === "rejected") && (
                    <button
                      onClick={() => {
                        markUnavailable(d.id)
                          .then(() => setDocs((rows) => rows.map((r) => (r.id === d.id ? { ...r, status: "not_available" } : r))))
                          .catch((e: unknown) => setNotice(e instanceof Error ? e.message : "Could not save."));
                      }}
                      className="h-8 rounded-lg border border-forest/25 px-3 text-[11.5px]"
                    >
                      Cannot find it
                    </button>
                  )}
                </div>
              </li>
            );
          })}
          {docs.length === 0 && <li className="py-3 text-[13px] text-forest/60">PRAN has not asked for anything yet.</li>}
        </ul>
        <p className="mt-3 text-[11.5px] leading-relaxed text-forest/45">
          Upload is off in this build: it needs the private storage bucket, and a button that silently discards a file
          is worse than no button.
        </p>
      </Panel>

      {!readOnly && (
        <Panel className="mt-4">
          <Label>Send them to PRAN</Label>
          <p className="mt-1.5 max-w-[62ch] text-[13px] leading-relaxed text-forest/70">
            {outstanding.length
              ? `${outstanding.length} still outstanding. Mark any you cannot find as unavailable first: a stated limitation is more honest than an estimate.`
              : "Everything requested has arrived or been marked unavailable. Sending hands the step to PRAN."}
          </p>
          <button
            onClick={() => {
              submitStage(member.id, "documents")
                .then(() => setNotice("Sent. The next step opens when PRAN approves it."))
                .catch((e: unknown) => setNotice(e instanceof Error ? e.message : "Could not send."));
            }}
            className="mt-3 h-10 rounded-lg bg-forest px-4 text-[13.5px] font-medium text-white"
          >
            Send to PRAN
          </button>
          {notice && <p className="mt-2 text-[12.5px] text-forest/75">{notice}</p>}
        </Panel>
      )}
    </MemberShell>
  );
}
