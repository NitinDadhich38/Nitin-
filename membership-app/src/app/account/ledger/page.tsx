"use client";

import { useEffect, useState } from "react";

import { Locked, MemberShell } from "@/components/shell";
import { ConfigNotice, ErrorNotice, Label, Panel, Pill, Stat } from "@/components/ui";
import { isConfigured } from "@/lib/config";
import { confirmAssumption, ledger, myMember, stageState, submitStage, type LedgerRow, type MemberRow } from "@/lib/data";
import { date, t } from "@/lib/format";
import { canOpen, type Stage, type Submission } from "@/lib/gate";

export default function Ledger() {
  const [member, setMember] = useState<MemberRow | null>(null);
  const [stage, setStage] = useState<Stage>("intake");
  const [subs, setSubs] = useState<Submission[]>([]);
  const [led, setLed] = useState<LedgerRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<"summary" | "inputs" | "assumptions">("summary");

  useEffect(() => {
    if (!isConfigured()) return;
    (async () => {
      try {
        const m = await myMember();
        if (!m) {
          window.location.replace("/sign-in/");
          return;
        }
        const [st, row] = await Promise.all([stageState(m.id), ledger()]);
        setMember(m);
        setStage(st.stage);
        setSubs(st.submissions);
        setLed(row);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    })();
  }, []);

  if (!isConfigured()) return <ConfigNotice />;
  if (error) return <ErrorNotice message={error} />;
  if (!member) return <p className="p-10 text-[13px] text-forest/60">Opening your footprint…</p>;
  if (!canOpen("footprint", stage)) {
    return (
      <MemberShell name={member.full_name} memberNo={member.member_no} stage={stage}>
        <Locked what="Your footprint" />
      </MemberShell>
    );
  }

  if (!led) {
    return (
      <MemberShell name={member.full_name} memberNo={member.member_no} stage={stage}>
        <Panel>
          <Label>Being built</Label>
          <h1 className="mt-1.5 text-xl font-medium">PRAN is building this.</h1>
          <p className="mt-1.5 max-w-[60ch] text-[13.5px] leading-relaxed text-forest/70">
            Every line is built from your intake and your documents, with a factor, a source and a date against it.
          </p>
        </Panel>
      </MemberShell>
    );
  }

  const open = led.assumptions.filter((a) => a.status === "open");
  const submitted = subs.some((s) => s.stage === "footprint");
  const total = led.total_tco2e || 1;

  return (
    <MemberShell name={member.full_name} memberNo={member.member_no} stage={stage}>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-forest/15 pb-4">
        <div>
          <Label>Footprint</Label>
          <h1 className="mt-1.5 text-2xl font-medium tracking-tight">Your footprint for the year.</h1>
          <p className="mt-1.5 max-w-[64ch] text-[13.5px] leading-relaxed text-forest/70">
            Version {led.version}, published {date(led.published_at)} under {led.method_version}. Every line can be
            opened to the document or answer behind it.
          </p>
        </div>
        <Pill tone="neutral">v{led.version}</Pill>
      </header>

      <div className="mb-4 flex gap-1 border-b border-forest/15">
        {([["summary", "Summary"], ["inputs", "Every input"], ["assumptions", "Assumptions"]] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-3 py-2 text-[12.5px] ${tab === k ? "border-forest font-medium" : "border-transparent text-forest/60"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "summary" && (
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Panel>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <Stat label="Tonnes for the year" value={t(led.total_tco2e)} unit="t" hint="Not yet independently reviewed" />
              <div className="text-right">
                <p className="text-[10.5px] uppercase tracking-[0.16em] text-forest/55">Margin</p>
                <p className="mt-1 text-[14px] tabular-nums">± {t(led.margin_tco2e)} t</p>
              </div>
            </div>
            <div className="mt-5 space-y-2.5">
              {Object.entries(
                led.lines.reduce<Record<string, number>>((acc, l) => {
                  acc[l.category] = (acc[l.category] ?? 0) + Number(l.tco2e);
                  return acc;
                }, {}),
              )
                .sort((a, b) => b[1] - a[1])
                .map(([cat, v]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-[12.5px]">
                      <span className="text-forest/80">{cat}</span>
                      <span className="tabular-nums">{v.toFixed(1)} t</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-forest/10">
                      <div className="h-full rounded-full bg-forest/70" style={{ width: `${Math.max(2, Math.round((v / total) * 100))}%` }} />
                    </div>
                  </div>
                ))}
            </div>
            <div className="mt-5 grid gap-4 border-t border-forest/10 pt-4 sm:grid-cols-2">
              <Stat label="Credits needed" value={t(led.credit_need_tco2e)} unit="t" hint="The footprint plus the margin" />
              <Stat label="Plan" value={member.plan_code === "one" ? "220" : "320"} unit="t" hint="The cap you are measured against" />
            </div>
          </Panel>
          <Panel className="bg-sand">
            <Label>Nothing has been retired</Label>
            <p className="mt-2 text-[13.5px] leading-relaxed text-forest/80">
              Your credits needed join the pool. Nothing has been bought or retired yet: the retirement happens once, in
              March, for everyone.
            </p>
          </Panel>
        </div>
      )}

      {tab === "inputs" && (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-[12.5px]">
              <thead>
                <tr className="text-[10.5px] uppercase tracking-[0.12em] text-forest/55">
                  <th className="pb-2">Line</th>
                  <th className="pb-2">Activity</th>
                  <th className="pb-2 text-right">tCO₂e</th>
                  <th className="pb-2 text-center">Class</th>
                  <th className="pb-2">Source</th>
                </tr>
              </thead>
              <tbody>
                {led.lines.map((l) => (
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
        </Panel>
      )}

      {tab === "assumptions" && (
        <div className="space-y-3">
          {led.assumptions.map((a) => (
            <Panel key={a.id}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13.5px] font-medium">{a.text}</p>
                <Pill tone={a.status === "open" ? "wait" : "good"}>{a.status === "open" ? "To confirm" : a.status === "confirmed" ? "Confirmed" : "Corrected"}</Pill>
              </div>
              <p className="mt-1.5 text-[12.5px] text-forest/65">{a.consequence}</p>
              {a.status === "open" && stage === "footprint" && (
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      confirmAssumption(a.id, "confirmed", member.full_name)
                        .then(() => setLed({ ...led, assumptions: led.assumptions.map((x) => (x.id === a.id ? { ...x, status: "confirmed" } : x)) }))
                        .catch((e: unknown) => setNotice(e instanceof Error ? e.message : "Could not save."));
                    }}
                    className="h-9 rounded-lg bg-forest px-3.5 text-[12.5px] font-medium text-white"
                  >
                    That is right
                  </button>
                  <button
                    onClick={() => {
                      confirmAssumption(a.id, "corrected", member.full_name)
                        .then(() => setLed({ ...led, assumptions: led.assumptions.map((x) => (x.id === a.id ? { ...x, status: "corrected" } : x)) }))
                        .catch((e: unknown) => setNotice(e instanceof Error ? e.message : "Could not save."));
                    }}
                    className="h-9 rounded-lg border border-forest/25 px-3.5 text-[12.5px]"
                  >
                    Correct it
                  </button>
                </div>
              )}
            </Panel>
          ))}
          <Panel>
            <Label>Left out, with reasons</Label>
            <ul className="mt-2 space-y-3">
              {led.exclusions.map((e) => (
                <li key={e.id}>
                  <p className="text-[13px] font-medium">{e.text}</p>
                  <p className="text-[12px] text-forest/60">{e.reason}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}

      {!submitted && stage === "footprint" && (
        <Panel className="mt-4">
          <Label>Send it to PRAN</Label>
          <p className="mt-1.5 max-w-[62ch] text-[13px] leading-relaxed text-forest/70">
            {open.length
              ? `${open.length} assumption${open.length === 1 ? "" : "s"} still to confirm.`
              : "Every assumption is confirmed. Sending hands the step to PRAN, which re-performs the three largest lines before anything moves on."}
          </p>
          <button
            onClick={() => {
              submitStage(member.id, "footprint")
                .then(() => setNotice("Sent. The certificate page opens when PRAN approves it."))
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
