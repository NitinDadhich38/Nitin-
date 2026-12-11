import type { Metadata } from "next";
import Link from "next/link";

import { ActionForm } from "@/components/membership/action-form";
import { LedgerTabs } from "@/components/membership/ledger-tabs";
import { LockedStage } from "@/components/membership/locked-stage";
import { MemberPage } from "@/components/membership/member-page";
import { Bar, Panel, Pill, SectionLabel, Stat } from "@/components/membership/ui";
import { getMemberContext, guardStage } from "@/lib/membership/access";
import { NEVER_REVIEWED, STATE_COPY } from "@/lib/membership/copy";
import { date, t } from "@/lib/membership/format";
import { byCategory, PLAN_CAP_TCO2E } from "@/lib/membership/ledger";
import * as store from "@/lib/membership/store";
import { isSubmitted } from "@/lib/membership/stages";

export const metadata: Metadata = { title: "Your footprint", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LedgerPage() {
  const ctx = await getMemberContext();
  const gate = guardStage(ctx, "footprint");

  if (!gate.ok) {
    return (
      <MemberPage ctx={ctx} active="/membership/account/ledger" title="Your footprint">
        <LockedStage ctx={ctx} required="footprint" gateReason={gate.reason} />
      </MemberPage>
    );
  }

  const ledger = await store.ledgerFor(ctx.member.id);
  const submitted = isSubmitted("footprint", ctx.submissions);
  const cap = PLAN_CAP_TCO2E[ctx.member.plan_code];

  if (!ledger) {
    return (
      <MemberPage ctx={ctx} active="/membership/account/ledger" title="Your footprint">
        <Panel>
          <SectionLabel>Being built</SectionLabel>
          <h2 className="mt-2 font-display text-2xl font-medium text-pran-forest">PRAN is building this.</h2>
          <p className="mt-2 max-w-[60ch] text-[14px] leading-relaxed text-pran-forest/70">
            Every line is built from your intake and your documents, with a factor, a source and a date against it.
            When it is published you will see the number, the lines behind it, and the assumptions to confirm.
          </p>
        </Panel>
      </MemberPage>
    );
  }

  const open = ledger.assumptions.filter((a) => a.status === "open");
  const categories = byCategory(ledger.lines);

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/ledger"
      title="Your footprint for the year."
      line={`Version ${ledger.version}, published ${date(ledger.published_at)} under ${ledger.method_version}. Every line can be opened to the document or answer behind it.`}
      meta={<Pill tone="neutral">v{ledger.version}</Pill>}
    >
      <LedgerTabs active="/membership/account/ledger" />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <Stat label="Tonnes for the year" value={t(ledger.total_tco2e)} unit="t" hint={NEVER_REVIEWED} />
            <div className="text-right">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-pran-forest/55">Margin</p>
              <p className="mt-1 text-[15px] tabular-nums text-pran-forest">± {t(ledger.margin_tco2e)} t</p>
              <p className="mt-0.5 text-[11.5px] text-pran-forest/50">
                {((ledger.margin_tco2e / ledger.total_tco2e) * 100).toFixed(1)}% of the total
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3.5">
            {categories.map((row) => (
              <Bar key={row.category} label={row.category} value={row.tco2e} total={ledger.total_tco2e} />
            ))}
          </div>

          <div className="mt-6 grid gap-4 border-t border-pran-forest/10 pt-5 sm:grid-cols-2">
            <Stat
              label="Credits needed"
              value={t(ledger.credit_need_tco2e)}
              unit="t"
              hint="The footprint plus the margin"
            />
            <Stat
              label="Your plan"
              value={cap ? String(cap) : "—"}
              unit="t"
              hint={cap ? `${ledger.credit_need_tco2e <= cap ? "Inside" : "Above"} your plan, by ${t(Math.abs(cap - ledger.credit_need_tco2e))} tonnes` : undefined}
            />
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel className="border-pran-forest/20 bg-pran-cream">
            <SectionLabel>Nothing has been retired</SectionLabel>
            <p className="mt-2 text-[14px] leading-relaxed text-pran-forest/80">
              {STATE_COPY.inPool.body} A certificate does not exist yet, and none can before the retirement is
              verified.
            </p>
          </Panel>

          <Panel>
            <SectionLabel>What is left</SectionLabel>
            {open.length > 0 ? (
              <>
                <p className="mt-2 text-[14px] leading-relaxed text-pran-forest/75">
                  {open.length} assumption{open.length === 1 ? "" : "s"} to confirm. Each says what changes if you
                  answer otherwise.
                </p>
                <Link
                  href="/membership/account/ledger/assumptions"
                  className="mt-4 inline-flex h-11 items-center rounded-btn bg-pran-forest px-5 text-[14px] font-medium text-white hover:bg-pran-forest/90"
                >
                  Confirm assumptions
                </Link>
              </>
            ) : submitted ? (
              <p className="mt-2 text-[14px] leading-relaxed text-pran-forest/75">
                Sent to PRAN on {date(ctx.submissions.find((s) => s.stage === "footprint")?.submitted_at ?? null)}.
                The certificate page opens once it is approved.
              </p>
            ) : (
              <>
                <p className="mt-2 text-[14px] leading-relaxed text-pran-forest/75">
                  Every assumption is confirmed. Sending this hands the step to PRAN, which re-performs the three
                  largest lines before anything moves on.
                </p>
                <div className="mt-4">
                  <ActionForm
                    endpoint="/api/membership/submit"
                    payload={{ stage: "footprint" }}
                    label="Send to PRAN"
                    pendingLabel="Sending…"
                  />
                </div>
              </>
            )}
          </Panel>

          <Panel>
            <SectionLabel>How to read this</SectionLabel>
            <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-pran-forest/70">
              <li>Two decimals, summed exactly. Nothing is rounded to look tidy.</li>
              <li>Classes A to D are shown on every line, so a survey default never looks like a metered reading.</li>
              <li>The margin is half the combined uncertainty of the lines, capped at ten percent.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </MemberPage>
  );
}
