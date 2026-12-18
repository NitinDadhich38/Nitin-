"use client";

import { useEffect, useState } from "react";

import { AdminShell } from "@/components/shell";
import { ConfigNotice, ErrorNotice, Label, Notice, Panel, Pill } from "@/components/ui";
import { demoView, setDemoView } from "@/demo/store";
import { isConfigured } from "@/lib/config";
import { approve, myStaff, pendingApprovals, type MemberRow, type StaffRow , DEMO_MODE } from "@/lib/data";
import { dateTime, no as pad } from "@/lib/format";
import { STAGE_META, type Stage } from "@/lib/gate";

interface Row {
  member: MemberRow;
  fromStage: Stage;
  toStage: Stage | null;
  submittedAt: string;
}

export default function Approvals() {
  const [staff, setStaff] = useState<StaffRow | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  async function load() {
    const me = await myStaff();
    if (!me) {
      setForbidden(true);
      return;
    }
    setStaff(me);
    setRows(await pendingApprovals());
  }

  useEffect(() => {
    if (!isConfigured()) return;
    load().catch((e: unknown) => setError(e instanceof Error ? e.message : "Unknown error"));
  }, []);

  if (!isConfigured()) return <ConfigNotice />;
  if (error) return <ErrorNotice message={error} />;
  if (forbidden)
    return (
      <div className="mx-auto max-w-[58ch] px-5 py-16">
        <Notice
          tone="stop"
          title="Staff only"
          body="This account is not a staff row. The database refuses staff reads and writes without one, which is why this page shows nothing rather than a list of members."
        />
      </div>
    );
  if (!staff) return <p className="p-10 text-[13px] text-forest/60">Checking your staff row…</p>;

  return (
    <AdminShell name={staff.name}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-forest/15 pb-4">
        <div>
          <Label>Approvals</Label>
          <h1 className="mt-1.5 text-2xl font-medium tracking-tight">Every stage waiting for a person.</h1>
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] leading-relaxed text-forest/70">
            Approving is what opens the member&apos;s next page. The database refuses anything else: only a staff row can
            insert an approval, and a stage cannot be skipped.
          </p>
        </div>
        <Pill tone={rows.length ? "wait" : "good"}>{rows.length} waiting</Pill>
      </header>

      {rows.length === 0 && (
        <Panel>
          <p className="text-[13.5px] text-forest/70">Nothing is waiting. Every step has been approved or has not been sent yet.</p>
        </Panel>
      )}

      <div className="space-y-3">
        {rows.map((row) => (
          <Panel key={row.member.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] text-forest/45">No. {pad(row.member.member_no)}</p>
                <h2 className="mt-1 text-lg font-medium">{row.member.full_name}</h2>
                <p className="mt-1 text-[12.5px] text-forest/65">
                  Sent {STAGE_META[row.fromStage].title.toLowerCase()} on {dateTime(row.submittedAt)}.
                </p>
              </div>
              <Pill tone="wait">Waiting on you</Pill>
            </div>
            <div className="mt-3 rounded-lg bg-paper px-3 py-2">
              <p className="text-[11px] uppercase tracking-[0.14em] text-forest/50">Approving opens</p>
              <p className="mt-0.5 text-[13px]">{row.toStage ? STAGE_META[row.toStage].title : "—"}</p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                value={notes[row.member.id] ?? ""}
                onChange={(e) => setNotes((n) => ({ ...n, [row.member.id]: e.target.value }))}
                placeholder="What you checked (kept on the record)"
                className="h-10 min-w-[240px] flex-1 rounded-lg border border-forest/20 px-3 text-[13px]"
              />
              <button
                onClick={() => {
                  if (!row.toStage) return;
                  approve(row.member.id, row.toStage, notes[row.member.id] ?? "")
                    .then(() => {
                      setNotice(`Approved. ${row.member.full_name.split(" ")[0]}'s next page is open.`);
                      setRows((r) => r.filter((x) => x.member.id !== row.member.id));
                    })
                    .catch((e: unknown) => setNotice(e instanceof Error ? e.message : "Could not approve."));
                }}
                className="h-10 rounded-lg bg-forest px-4 text-[13px] font-medium text-white"
              >
                Approve and open
              </button>
            </div>
          </Panel>
        ))}
      </div>
      {notice && <p className="mt-3 text-[12.5px] text-forest/75">{notice}</p>}

      <Panel className="mt-4">
        <Label>What approving does not do</Label>
        <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-forest/70">
          <li>It does not publish a footprint. Publishing is its own event with its own checks.</li>
          <li>It does not add a member to the pool. The pool takes published footprints whose assumptions are confirmed.</li>
          <li>It does not issue a certificate. That needs a passed three-record match after the March retirement.</li>
        </ul>
      </Panel>
    </AdminShell>
  );
}
