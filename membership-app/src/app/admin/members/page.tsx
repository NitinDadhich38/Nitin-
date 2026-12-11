"use client";

import { useEffect, useState } from "react";

import { AdminShell } from "@/components/shell";
import { ConfigNotice, ErrorNotice, Label, Notice, Panel, Pill } from "@/components/ui";
import { demoView, setDemoView } from "@/demo/store";
import { isConfigured } from "@/lib/config";
import { allMembers, myStaff, payments, requests, stageState, type MemberRow, type StaffRow , DEMO_MODE } from "@/lib/data";
import { date, no as pad } from "@/lib/format";
import { STAGE_META, type Stage } from "@/lib/gate";

interface Row {
  member: MemberRow;
  stage: Stage;
  submitted: boolean;
  received: number;
}

export default function Members() {
  const [staff, setStaff] = useState<StaffRow | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [reqs, setReqs] = useState<Array<Record<string, unknown>>>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    if (DEMO_MODE && demoView() === "member") {
      // Opening an admin address in the demo switches to the staff side rather
      // than showing "staff only" to the person who just clicked Admin view.
      setDemoView("staff");
      window.location.reload();
      return;
    }
    if (!isConfigured()) return;
    (async () => {
      try {
        const me = await myStaff();
        if (!me) {
          setForbidden(true);
          return;
        }
        setStaff(me);
        const members = await allMembers();
        const built: Row[] = [];
        for (const m of members) {
          const st = await stageState(m.id);
          const pays = await payments(m.id);
          built.push({
            member: m,
            stage: st.stage,
            submitted: st.submissions.some((s) => s.stage === st.stage),
            received: pays.reduce((sum, p) => sum + Number(p.amount_inr), 0),
          });
        }
        setRows(built);
        setReqs(await requests().catch(() => []));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    })();
  }, []);

  if (!isConfigured()) return <ConfigNotice />;
  if (error) return <ErrorNotice message={error} />;
  if (forbidden)
    return (
      <div className="mx-auto max-w-[58ch] px-5 py-16">
        <Notice tone="stop" title="Staff only" body="This account is not a staff row, so the database returns no members." />
      </div>
    );
  if (!staff) return <p className="p-10 text-[13px] text-forest/60">Loading members…</p>;

  return (
    <AdminShell name={staff.name}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-forest/15 pb-4">
        <div>
          <Label>Members</Label>
          <h1 className="mt-1.5 text-2xl font-medium tracking-tight">If a member is not here, they have not paid.</h1>
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] leading-relaxed text-forest/70">
            Requests are separate: an enquiry is not a member, and mixing them would let an unpaid person acquire a
            number.
          </p>
        </div>
        <Pill tone="neutral">{rows.length} members</Pill>
      </header>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[12.5px]">
            <thead>
              <tr className="text-[10.5px] uppercase tracking-[0.12em] text-forest/55">
                <th className="pb-2">No.</th>
                <th className="pb-2">Member</th>
                <th className="pb-2">Stage</th>
                <th className="pb-2">Next action</th>
                <th className="pb-2">Joined</th>
                <th className="pb-2 text-right">Received</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.member.id}
                  onClick={() => setSelected(r.member.member_no === selected ? null : r.member.member_no)}
                  className="cursor-pointer border-t border-forest/10 hover:bg-paper/60"
                >
                  <td className="py-2.5 font-mono text-[11.5px] text-forest/55">{pad(r.member.member_no)}</td>
                  <td className="py-2.5 font-medium">{r.member.full_name}</td>
                  <td className="py-2.5">{STAGE_META[r.stage].title}</td>
                  <td className="py-2.5 text-forest/70">
                    {r.submitted ? "Approve the step with you" : `Waiting on the member: ${STAGE_META[r.stage].title.toLowerCase()}`}
                  </td>
                  <td className="py-2.5 text-forest/60">{date(r.member.joined_on)}</td>
                  <td className="py-2.5 text-right tabular-nums">₹{r.received.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11.5px] text-forest/45">Tap a row to open the member&apos;s stage record.</p>
      </Panel>

      {selected !== null && (
        <Panel className="mt-4">
          <Label>Member {pad(selected)}</Label>
          <p className="mt-2 text-[12.5px] leading-relaxed text-forest/70">
            The full member record — intake answers, documents, payments and the stage history — lives in the admin
            screens that were ported first. This page carries the list and the payments total; the rest is the next
            port.
          </p>
        </Panel>
      )}

      <Panel className="mt-4">
        <Label>Requests waiting ({reqs.filter((r) => r.decision === "pending").length})</Label>
        <ul className="mt-2 space-y-2">
          {reqs.filter((r) => r.decision === "pending").map((r) => (
            <li key={String(r.id)} className="rounded-lg border border-forest/10 px-3 py-2">
              <p className="text-[13px] font-medium">{String(r.name)}</p>
              <p className="text-[11.5px] text-forest/55">
                {String(r.city ?? "No city")} · {String(r.plan_interest)} · {r.mail_state === "failed" ? "confirmation email failed" : "confirmation sent"}
              </p>
            </li>
          ))}
          {reqs.filter((r) => r.decision === "pending").length === 0 && (
            <li className="text-[12.5px] text-forest/60">Nothing waiting.</li>
          )}
        </ul>
      </Panel>
    </AdminShell>
  );
}
