import type { Metadata } from "next";
import Link from "next/link";

import { MemberPage } from "@/components/membership/member-page";
import { Bar, Panel, Pill, SectionLabel, Stat } from "@/components/membership/ui";
import { getMemberContext } from "@/lib/membership/access";
import { STATE_COPY } from "@/lib/membership/copy";
import { date, memberNo, t } from "@/lib/membership/format";
import { byCategory, PLAN_CAP_TCO2E } from "@/lib/membership/ledger";
import * as store from "@/lib/membership/store";
import { STAGE_META, STAGE_ORDER, isSubmitted, stageStatus, type Stage } from "@/lib/membership/stages";

export const metadata: Metadata = { title: "Your year", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const STATUS_PILL: Record<string, { tone: "open" | "good" | "wait" | "neutral"; label: string }> = {
  open: { tone: "open", label: "Open now" },
  submitted: { tone: "wait", label: "With PRAN" },
  approved: { tone: "good", label: "Approved" },
  locked: { tone: "neutral", label: "Opens later" },
};

const STEP_HREF: Record<Stage, string> = {
  intake: "/membership/account/intake",
  documents: "/membership/account/documents",
  footprint: "/membership/account/ledger",
  certificate: "/membership/account/certificate",
};

export default async function AccountPage() {
  const ctx = await getMemberContext();
  const [ledger, docs, intakeRow, manager, poolView] = await Promise.all([
    store.ledgerFor(ctx.member.id),
    store.documents(ctx.member.id),
    store.intake(ctx.member.id),
    store.staffById(ctx.member.manager_id),
    store.pool(ctx.member.fy_pool),
  ]);

  const submitted = isSubmitted(ctx.stage, ctx.submissions);
  const openAssumptions = ledger?.assumptions.filter((a) => a.status === "open").length ?? 0;
  const outstandingDocs = docs.filter((d) => d.status === "requested" || d.status === "rejected").length;
  const cap = PLAN_CAP_TCO2E[ctx.member.plan_code];

  let action: { title: string; body: string; href: string; cta: string } | null = null;
  if (!submitted) {
    if (ctx.stage === "intake") {
      const answered = intakeRow?.answers.filter((a) => a.value && a.value.trim()).length ?? 0;
      action = {
        title: answered > 0 ? "Finish your intake" : "Start your intake",
        body: `${answered} answers saved.`,
        href: STEP_HREF.intake,
        cta: answered > 0 ? "Continue" : "Begin",
      };
    } else if (ctx.stage === "documents") {
      action = {
        title:
          outstandingDocs > 0
            ? `${outstandingDocs} document${outstandingDocs === 1 ? "" : "s"} outstanding`
            : "Documents received",
        body:
          outstandingDocs > 0
            ? "Upload or mark each requested item unavailable."
            : "Send the documents to PRAN for review.",
        href: STEP_HREF.documents,
        cta: outstandingDocs > 0 ? "Open the list" : "Send to PRAN",
      };
    } else if (ctx.stage === "footprint" && !ledger) {
      action = {
        title: "Get ready for your lifestyle interview",
        body: "PRAN will contact you to schedule the interview.",
        href: "/membership/account/intake",
        cta: "Review your answers",
      };
    } else if (ctx.stage === "footprint" && ledger) {
      action =
        openAssumptions > 0
          ? {
              title: `${openAssumptions} assumption${openAssumptions === 1 ? "" : "s"} to confirm`,
              body: "Review each assumption before sending your response.",
              href: "/membership/account/ledger/assumptions",
              cta: "Confirm",
            }
          : {
              title: "Your footprint is ready to send",
              body: "Send your readback to PRAN for approval.",
              href: "/membership/account/ledger",
              cta: "Review and send",
            };
    }
  }

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account"
      title={`Your year, ${ctx.member.full_name.split(" ")[0]}.`}
      line={`Membership number ${memberNo(ctx.member.member_no)}, opened ${date(ctx.member.joined_on)}. Four things are yours this year; everything else is PRAN's work, shown so you can see it moving.`}
      meta={<Pill tone="neutral">Joined {date(ctx.member.joined_on)}</Pill>}
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Panel className="flex flex-col justify-between">
          <div>
            <SectionLabel>{action ? "What needs you" : "Nothing needs you"}</SectionLabel>
            {action ? (
              <>
                <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-pran-forest">{action.title}</h2>
                <p className="mt-2 max-w-[52ch] text-[14px] leading-relaxed text-pran-forest/70">{action.body}</p>
              </>
            ) : (
              <>
                <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-pran-forest">
                  {submitted ? "With PRAN for approval" : "The record is with PRAN"}
                </h2>
                <p className="mt-2 max-w-[52ch] text-[14px] leading-relaxed text-pran-forest/70">
                  {submitted
                    ? "PRAN will review this step and open the next one if approved."
                    : "Your certificate will appear after the pooled retirement is verified."}
                </p>
              </>
            )}
          </div>
          {action && (
            <Link
              href={action.href}
              className="mt-6 inline-flex h-11 w-fit items-center rounded-btn bg-pran-forest px-5 text-[14px] font-medium text-white hover:bg-pran-forest/90"
            >
              {action.cta}
            </Link>
          )}
        </Panel>

        <Panel>
          <SectionLabel>Your contact</SectionLabel>
          <p className="mt-2 font-display text-lg font-medium text-pran-forest">{manager?.name ?? "—"}</p>
          <a
            href={`https://wa.me/${manager?.whatsapp ?? ""}`}
            className="mt-4 inline-flex h-10 items-center rounded-btn border border-pran-forest/25 px-4 text-[13.5px] font-medium text-pran-forest hover:bg-pran-cream"
            rel="noreferrer"
            target="_blank"
          >
            Open WhatsApp
          </a>
        </Panel>
      </div>

      <section className="mt-6">
        <SectionLabel>The four steps</SectionLabel>
        <ol className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {STAGE_ORDER.map((stage) => {
            const status = stageStatus(stage, ctx.stage, ctx.submissions, ctx.approvals);
            const pill = STATUS_PILL[status];
            const meta = STAGE_META[stage];
            const body = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-pran-forest/40">0{meta.step}</span>
                  <Pill tone={pill.tone}>{pill.label}</Pill>
                </div>
                <p className="mt-3 font-display text-[15.5px] font-medium leading-snug text-pran-forest">
                  {meta.title}
                </p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-pran-forest/60">{meta.memberLine}</p>
              </>
            );
            const shell =
              "block rounded-card border bg-white p-4 transition-colors " +
              (status === "open" ? "border-pran-forest/35 hover:border-pran-forest" : "border-pran-forest/10");
            return (
              <li key={stage}>
                {status === "open" ? (
                  <Link href={STEP_HREF[stage]} className={shell}>
                    {body}
                  </Link>
                ) : (
                  <div className={shell}>{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Panel>
          <SectionLabel>Where the year stands</SectionLabel>
          {ledger ? (
            <>
              <div className="mt-4 grid gap-5 sm:grid-cols-3">
                <Stat label="Your footprint" value={t(ledger.total_tco2e)} unit="t" hint="Not yet independently reviewed" />
                <Stat label="Coverage target" value={t(ledger.credit_need_tco2e)} unit="t" hint="Rounded up to whole tonnes" />
                <Stat
                  label="Your plan"
                  value={cap ? String(cap) : "—"}
                  unit="t"
                  hint={cap ? `${ledger.credit_need_tco2e <= cap ? "Inside" : "Above"} the plan cap` : undefined}
                />
              </div>
              <div className="mt-6 space-y-3">
                {byCategory(ledger.lines).map((row) => (
                  <Bar key={row.category} label={row.category} value={row.tco2e} total={ledger.total_tco2e} />
                ))}
              </div>
              <Link
                href="/membership/account/ledger"
                className="mt-5 inline-flex text-[13px] font-medium text-pran-forest underline underline-offset-4"
              >
                Open the footprint, line by line
              </Link>
            </>
          ) : (
            <p className="mt-3 max-w-[56ch] text-[14px] leading-relaxed text-pran-forest/70">
              {STATE_COPY.joined.body(memberNo(ctx.member.member_no))} Your estimate appears here after intake, documents, and interview.
            </p>
          )}
        </Panel>

        <Panel>
          <SectionLabel>The pool this year</SectionLabel>
          <Stat
            label="Pool so far"
            value={t(poolView.total_tco2e)}
            unit="t"
            hint="Nothing has been bought or retired yet"
          />
          <Link
            href="/membership/account/pool"
            className="mt-4 inline-flex text-[13px] font-medium text-pran-forest underline underline-offset-4"
          >
            Pool notes
          </Link>
        </Panel>
      </div>
    </MemberPage>
  );
}
