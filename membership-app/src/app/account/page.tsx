"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Locked, MemberShell, Steps } from "@/components/shell";
import { ConfigNotice, ErrorNotice, Label, Panel, Pill, Stat } from "@/components/ui";
import { isConfigured } from "@/lib/config";
import { documents, intake, ledger, myMember, poolTotal, stageState, type DocumentRow, type LedgerRow, type MemberRow } from "@/lib/data";
import { date, no as pad, t } from "@/lib/format";
import { canOpen, type Approval, type Stage, type Submission } from "@/lib/gate";

interface State {
  member: MemberRow;
  stage: Stage;
  submissions: Submission[];
  approvals: Approval[];
  docs: DocumentRow[];
  intakeStatus: string | null;
  ledger: LedgerRow | null;
  pool: number;
}

export default function Account() {
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured()) return;
    (async () => {
      try {
        const member = await myMember();
        if (!member) {
          window.location.replace("/sign-in/");
          return;
        }
        const [st, docs, intakeRow, led, pool] = await Promise.all([
          stageState(member.id),
          documents(),
          intake(),
          ledger(),
          poolTotal(member.fy_pool),
        ]);
        setState({
          member,
          stage: st.stage,
          submissions: st.submissions,
          approvals: st.approvals,
          docs,
          intakeStatus: intakeRow?.status ?? null,
          ledger: led,
          pool,
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    })();
  }, []);

  if (!isConfigured()) return <ConfigNotice />;
  if (error) return <ErrorNotice message={error} />;
  if (!state) return <p className="p-10 text-[13px] text-forest/60">Opening your year…</p>;

  const { member, stage, submissions, approvals, docs, ledger: led, pool } = state;
  const submitted = submissions.some((s) => s.stage === stage);
  const openAssumptions = led?.assumptions.filter((a) => a.status === "open").length ?? 0;
  const outstanding = docs.filter((d) => d.status === "requested" || d.status === "rejected").length;

  let action: { title: string; body: string; href: string; cta: string } | null = null;
  if (!submitted) {
    if (stage === "intake") action = { title: "Your intake", body: "In pieces, over days. Rough answers are fine, and it saves as you go.", href: "/account/intake/", cta: "Open the intake" };
    else if (stage === "documents") action = { title: outstanding ? `${outstanding} document${outstanding === 1 ? "" : "s"} outstanding` : "Your documents are in", body: "Only what PRAN asked for. If one cannot be found, mark it unavailable and it becomes a stated limitation.", href: "/account/documents/", cta: "Open the list" };
    else if (stage === "footprint" && led) action = openAssumptions ? { title: `${openAssumptions} assumption${openAssumptions === 1 ? "" : "s"} to confirm`, body: "Each one says what changes if you answer otherwise.", href: "/account/ledger/", cta: "Confirm" } : { title: "Your footprint is ready to send", body: "Everything is confirmed. Sending hands the step to PRAN for the final check.", href: "/account/ledger/", cta: "Review and send" };
  }

  return (
    <MemberShell name={member.full_name} memberNo={member.member_no} stage={stage}>
      <header className="mb-5 border-b border-forest/15 pb-4">
        <Label>PRAN Membership</Label>
        <h1 className="mt-1.5 text-2xl font-medium tracking-tight">Your year, {member.full_name.split(" ")[0]}.</h1>
        <p className="mt-1.5 max-w-[64ch] text-[13.5px] leading-relaxed text-forest/70">
          Membership number {pad(member.member_no)}, opened {date(member.joined_on)}. Four things are yours this year;
          everything else is PRAN&apos;s work, shown so you can see it moving.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Panel>
          <Label>{action ? "What needs you" : "Nothing needs you"}</Label>
          <h2 className="mt-1.5 text-xl font-medium tracking-tight">
            {action ? action.title : submitted ? "With PRAN for approval" : "The record is with PRAN"}
          </h2>
          <p className="mt-1.5 max-w-[52ch] text-[13.5px] leading-relaxed text-forest/70">
            {action
              ? action.body
              : submitted
                ? "Your step has been sent. PRAN reads it, and the next page opens when it is approved."
                : "The certificate follows the March retirement. Until then there is nothing for you to do here."}
          </p>
          {action && (
            <Link href={action.href} className="mt-4 inline-flex h-10 items-center rounded-lg bg-forest px-4 text-[13.5px] font-medium text-white">
              {action.cta}
            </Link>
          )}
        </Panel>
        <Panel>
          <Label>Your contact</Label>
          <p className="mt-1.5 text-[15px] font-medium">Your named contact at PRAN</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-forest/65">
            Four working hours to reply. Two working days to a real answer. Your contact&apos;s number is on the
            introduction you were sent.
          </p>
        </Panel>
      </div>

      <section className="mt-5">
        <Label>The four steps</Label>
        <div className="mt-2.5">
          <Steps stage={stage} submissions={submissions} approvals={approvals} />
        </div>
      </section>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Panel>
          <Label>Where the year stands</Label>
          {led ? (
            <>
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                <Stat label="Your footprint" value={t(led.total_tco2e)} unit="t" hint="Not yet independently reviewed" />
                <Stat label="Credits needed" value={t(led.credit_need_tco2e)} unit="t" hint="Footprint plus the margin" />
                <Stat label="Plan" value={member.plan_code === "one" ? "220" : "320"} unit="t" hint="The cap you are measured against" />
              </div>
              <p className="mt-4 text-[12px] text-forest/50">
                Method {led.method_version}. Version {led.version}, published {date(led.published_at)}.
              </p>
            </>
          ) : (
            <p className="mt-2 max-w-[56ch] text-[13.5px] leading-relaxed text-forest/70">
              Nothing has been retired, and nothing is claimed yet. Your footprint appears here once PRAN has built and
              published it, which is after the intake and the documents.
            </p>
          )}
        </Panel>
        <Panel>
          <Label>The pool this year</Label>
          <div className="mt-3">
            <Stat label="Pool so far" value={t(pool)} unit="t" hint="Nothing has been bought or retired yet" />
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-forest/60">
            The retirement happens once, in March, for everyone.
          </p>
        </Panel>
      </div>
    </MemberShell>
  );
}
