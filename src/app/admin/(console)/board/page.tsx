import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { Pill } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { memberNo } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { currentStage, nextStage } from "@/lib/membership/stages";

export const metadata: Metadata = { title: "Board", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const COLUMNS: Array<{ key: string; title: string }> = [
  { key: "requests", title: "Requests" },
  { key: "intake", title: "Intake" },
  { key: "documents", title: "Documents" },
  { key: "footprint", title: "Footprint" },
  { key: "certificate", title: "Certificate" },
];

export default async function BoardPage() {
  const ctx = await getStaffContext();
  const [members, requests, pending] = await Promise.all([
    store.listMembers(),
    store.requests(),
    store.pendingApprovals(),
  ]);
  const buckets: Record<string, Array<{ id: string; no: number; name: string; line: string; flag?: string }>> = {
    requests: requests
      .filter((r) => r.decision !== "declined")
      .filter((r) => !members.some((m) => m.email.toLowerCase() === r.email.toLowerCase()))
      .map((r) => ({
        id: r.id,
        no: 0,
        name: r.name,
        line: r.decision === "accepted" ? "Fee pending" : "Under review",
        flag: r.invited_by?.trim() ? `Referred by ${r.invited_by.trim()}` : r.mail_state === "failed" ? "Email failed" : undefined,
      })),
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
    const line = submitted ? "Needs review" : "Waiting for member";
    const card = { id: m.id, no: m.member_no, name: m.full_name, line };
    if (stage === "certificate" || !next) buckets.certificate.push(card);
    else if (stage === "footprint") buckets.footprint.push(card);
    else if (stage === "documents") buckets.documents.push(card);
    else buckets.intake.push(card);
  }

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/board"
      title="Admin queue"
      meta={<Pill tone={pending.length ? "wait" : "good"}>{pending.length} approvals waiting</Pill>}
    >
      <div className="grid gap-4 xl:grid-cols-5">
        {COLUMNS.map((col) => (
          <section key={col.key} className="rounded-card border border-pran-forest/12 bg-white/60 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[12.5px] font-medium text-pran-forest">{col.title}</h2>
              <span className="font-mono text-[11px] text-pran-forest/40">{buckets[col.key].length}</span>
            </div>
            <div className="mt-3 space-y-2">
              {buckets[col.key].length === 0 && (
                <p className="rounded-lg border border-dashed border-pran-forest/15 px-2.5 py-3 text-[11.5px] text-pran-forest/35">
                  Nothing here.
                </p>
              )}
              {buckets[col.key].map((card) => (
                <Link
                  key={card.id}
                  href={card.no ? `/admin/members/${card.no}` : "/admin/requests"}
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

    </AdminPage>
  );
}
