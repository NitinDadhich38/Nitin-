import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, Pill, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { daysSince, memberNo } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { currentStage, nextStage, STAGE_META } from "@/lib/membership/stages";

export const metadata: Metadata = { title: "Board", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const COLUMNS: Array<{ key: string; title: string; line: string }> = [
  { key: "requests", title: "Requests", line: "Decide who is accepted" },
  { key: "intake", title: "Intake", line: "Read, then interview" },
  { key: "documents", title: "Documents", line: "Check every file" },
  { key: "footprint", title: "Footprint", line: "Build, check, publish" },
  { key: "certificate", title: "Approved for certificate", line: "In the pool, waiting for March" },
];

export default async function BoardPage() {
  const ctx = await getStaffContext();
  const [members, requests, pending] = await Promise.all([
    store.listMembers(),
    store.requests(),
    store.pendingApprovals(),
  ]);
  const pendingIds = new Set(pending.map((p) => p.member.id));

  const buckets: Record<string, Array<{ id: string; no: number; name: string; line: string; flag?: string }>> = {
    requests: requests
      .filter((r) => r.decision === "pending")
      .map((r) => ({ id: r.id, no: 0, name: r.name, line: r.city ?? "No city", flag: r.mail_state === "failed" ? "Email failed" : undefined })),
    intake: [],
    documents: [],
    footprint: [],
    certificate: [],
  };

  for (const m of members) {
    const state = await store.stageState(m.id);
    const stage = currentStage(state.approvals);
    const next = nextStage(stage);
    const submitted = state.submissions.some((s) => s.stage === stage);
    const line = submitted
      ? `Waiting on you: ${STAGE_META[stage].title.toLowerCase()}`
      : `${STAGE_META[stage].title} with the member`;
    const card = { id: m.id, no: m.member_no, name: m.full_name, line, flag: pendingIds.has(m.id) ? "Sent, awaiting approval" : undefined };
    if (stage === "certificate" || !next) buckets.certificate.push(card);
    else if (stage === "footprint") buckets.footprint.push(card);
    else if (stage === "documents") buckets.documents.push(card);
    else buckets.intake.push(card);
  }

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/board"
      title="What needs a person today."
      line="Columns are states, not tasks. A member sits in exactly one, which is how an omission becomes visible."
      meta={<Pill tone={pending.length ? "wait" : "good"}>{pending.length} approvals waiting</Pill>}
      rail={
        <RuleList
          items={[
            ["Nothing editable", "This is a view. Status comes from the records, so the board cannot become a second place where the truth is kept."],
            ["One next action", "Each card names the one thing that moves the member forward."],
            ["Designed to break", "At about fifty members a filtered list replaces this. Keeping it longer would be sentiment."],
          ]}
        />
      }
    >
      <div className="grid gap-4 xl:grid-cols-5">
        {COLUMNS.map((col) => (
          <section key={col.key} className="rounded-card border border-pran-forest/12 bg-white/60 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[12.5px] font-medium text-pran-forest">{col.title}</h2>
              <span className="font-mono text-[11px] text-pran-forest/40">{buckets[col.key].length}</span>
            </div>
            <p className="mt-0.5 text-[11px] leading-tight text-pran-forest/45">{col.line}</p>
            <div className="mt-3 space-y-2">
              {buckets[col.key].length === 0 && (
                <p className="rounded-lg border border-dashed border-pran-forest/15 px-2.5 py-3 text-[11.5px] text-pran-forest/35">
                  Nothing here.
                </p>
              )}
              {buckets[col.key].map((card) => (
                <Link
                  key={card.id}
                  href={card.no ? `/admin/members/${card.no}` : "/admin/members/new"}
                  className="block rounded-lg border border-pran-forest/12 bg-white p-3 transition-colors hover:border-pran-forest/35"
                >
                  <p className="text-[12.5px] font-medium leading-tight text-pran-forest">{card.name}</p>
                  {card.no > 0 && <p className="mt-0.5 font-mono text-[10.5px] text-pran-forest/40">No. {memberNo(card.no)}</p>}
                  <p className="mt-1.5 text-[11.5px] leading-snug text-pran-forest/60">{card.line}</p>
                  {card.flag && (
                    <p className="mt-1.5 text-[10.5px] font-medium uppercase tracking-[0.1em] text-amber-700">{card.flag}</p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      <Panel className="mt-5">
        <SectionLabel>Today, this week, this month</SectionLabel>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-[12px] text-pran-forest/50">Today</p>
            <p className="mt-1 text-[13.5px] text-pran-forest">
              {pending.length} approval{pending.length === 1 ? "" : "s"}, {requests.filter((r) => r.mail_state === "failed").length} failed email
              {requests.filter((r) => r.mail_state === "failed").length === 1 ? "" : "s"}
            </p>
          </div>
          <div>
            <p className="text-[12px] text-pran-forest/50">This week</p>
            <p className="mt-1 text-[13.5px] text-pran-forest">
              {(await store.allDocuments()).filter((d) => d.status === "requested" && daysSince(d.due_at) > 0).length} documents overdue
            </p>
          </div>
          <div>
            <p className="text-[12px] text-pran-forest/50">This month</p>
            <p className="mt-1 text-[13.5px] text-pran-forest">Pool locks 1 March 2027</p>
          </div>
        </div>
      </Panel>
    </AdminPage>
  );
}
