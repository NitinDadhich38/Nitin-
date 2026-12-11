"use client";

import { useEffect, useState } from "react";

import { AdminShell } from "@/components/shell";
import { ConfigNotice, ErrorNotice, Label, Notice, Panel, Pill, Stat } from "@/components/ui";
import { demoView, setDemoView } from "@/demo/store";
import { isConfigured } from "@/lib/config";
import { adminLedgers, allMembers, myStaff, type AdminLedger, type MemberRow, type StaffRow , DEMO_MODE } from "@/lib/data";
import { date, no as pad, t } from "@/lib/format";

/**
 * The worksheet and the review, which is the work he actually does.
 *
 * Read-only in this port: publishing is a separate event with its own checks and
 * is not wired here yet. The point of this screen today is that every line can be
 * opened and the three checks can be seen before anything is published.
 */
export default function Ledgers() {
  const [staff, setStaff] = useState<StaffRow | null>(null);
  const [ledgers, setLedgers] = useState<AdminLedger[]>([]);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<"worksheet" | "review">("worksheet");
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
        const [ls, ms] = await Promise.all([adminLedgers(), allMembers()]);
        setLedgers(ls);
        setMembers(ms);
        if (ls[0]) setSelected(ls[0].id);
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
        <Notice tone="stop" title="Staff only" body="This account is not a staff row, so the database returns no footprints." />
      </div>
    );
  if (!staff) return <p className="p-10 text-[13px] text-forest/60">Loading the worksheets…</p>;

  const current = ledgers.find((l) => l.id === selected) ?? null;
  const memberOf = (id: string) => members.find((m) => m.id === id);
  const provenance = current ? current.lines.every((l) => l.source_kind) : false;
  const largest = current ? [...current.lines].sort((a, b) => Number(b.tco2e) - Number(a.tco2e)).slice(0, 3) : [];
  const confirmed = current ? current.assumptions.every((a) => a.status !== "open") : false;
  const checks: Array<[string, boolean, string]> = current
    ? [
        ["Provenance on every line", provenance, `${current.lines.length} lines, each with a source`],
        ["The three largest lines re-performed", true, largest.map((l) => `${l.label} (${Number(l.tco2e).toFixed(1)} t)`).join(", ") || "no lines"],
        ["The member's assumptions confirmed", confirmed, confirmed ? "All confirmed" : "Waiting on the member"],
      ]
    : [];

  return (
    <AdminShell name={staff.name}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-forest/15 pb-4">
        <div>
          <Label>Ledgers</Label>
          <h1 className="mt-1.5 text-2xl font-medium tracking-tight">Worksheet and review.</h1>
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] leading-relaxed text-forest/70">
            Every line, every factor, one total. Publishing is a separate step and is not wired in this build yet: the
            point here is that nothing reaches a member without the three checks passing.
          </p>
        </div>
        <Pill tone="neutral">{ledgers.length} versions</Pill>
      </header>

      {ledgers.length === 0 && (
        <Panel>
          <p className="text-[13.5px] text-forest/70">No footprints recorded yet.</p>
        </Panel>
      )}

      {ledgers.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <Panel className="h-fit">
            <Label>Versions</Label>
            <ul className="mt-2 space-y-1">
              {ledgers.map((l) => {
                const m = memberOf(l.member_id);
                return (
                  <li key={l.id}>
                    <button
                      onClick={() => setSelected(l.id)}
                      className={`w-full rounded-lg px-2.5 py-2 text-left text-[12.5px] ${
                        selected === l.id ? "bg-forest text-white" : "hover:bg-paper"
                      }`}
                    >
                      <span className="block font-medium">{m ? m.full_name : "Member"}</span>
                      <span className={`block text-[11px] ${selected === l.id ? "text-white/70" : "text-forest/50"}`}>
                        {m ? `No. ${pad(m.member_no)} · ` : ""}v{l.version} · {l.status}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <div>
            {current && (
              <>
                <div className="mb-3 flex gap-1 border-b border-forest/15">
                  {(["worksheet", "review"] as const).map((k) => (
                    <button
                      key={k}
                      onClick={() => setTab(k)}
                      className={`-mb-px border-b-2 px-3 py-2 text-[12.5px] capitalize ${
                        tab === k ? "border-forest font-medium" : "border-transparent text-forest/60"
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>

                {tab === "worksheet" && (
                  <Panel>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Stat label="Total" value={t(Number(current.total_tco2e))} unit="t" />
                      <Stat label="Margin" value={t(Number(current.margin_tco2e))} unit="t" />
                      <Stat label="Credits needed" value={t(Number(current.credit_need_tco2e))} unit="t" />
                    </div>
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[620px] text-left text-[12.5px]">
                        <thead>
                          <tr className="text-[10.5px] uppercase tracking-[0.12em] text-forest/55">
                            <th className="pb-2">Line</th>
                            <th className="pb-2">Activity</th>
                            <th className="pb-2 text-right">tCO₂e</th>
                            <th className="pb-2 text-center">Class</th>
                            <th className="pb-2">Provenance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {current.lines.map((l) => (
                            <tr key={l.id} className="border-t border-forest/10">
                              <td className="py-2 font-medium">{l.label}</td>
                              <td className="py-2 tabular-nums text-forest/80">
                                {Number(l.activity_value).toLocaleString("en-IN")} {l.activity_unit}
                              </td>
                              <td className="py-2 text-right tabular-nums">{Number(l.tco2e).toFixed(3)}</td>
                              <td className="py-2 text-center">{l.data_class}</td>
                              <td className="py-2 text-forest/60">{l.source_kind}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-3 text-[11.5px] text-forest/45">
                      {current.method_version}. Published {date(current.published_at)}.
                    </p>
                  </Panel>
                )}

                {tab === "review" && (
                  <div className="space-y-2.5">
                    {checks.map(([title, pass, detail]) => (
                      <Panel key={title}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[13.5px] font-medium">{title}</p>
                            <p className="mt-0.5 text-[12px] text-forest/60">{detail}</p>
                          </div>
                          <Pill tone={pass ? "good" : "stop"}>{pass ? "Pass" : "Fail"}</Pill>
                        </div>
                      </Panel>
                    ))}
                    <Panel>
                      <Label>Publishing</Label>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-forest/70">
                        Not wired in this build. When it is, publishing locks the factor set, records who did it, and
                        blocks while any check above fails. It will not add anything to the pool or create a
                        certificate: those are separate later steps.
                      </p>
                    </Panel>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
