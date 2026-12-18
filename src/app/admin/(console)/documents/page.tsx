import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { Panel, Pill, RuleList, Td, Th } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { date, daysSince, memberNo } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { ActionForm } from "@/components/membership/action-form";

export const metadata: Metadata = { title: "Documents", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function DocumentsAdminPage() {
  const ctx = await getStaffContext();
  const [docs, members] = await Promise.all([store.allDocuments(), store.listMembers()]);
  const byMember = new Map(members.map((m) => [m.id, m]));
  const rows = docs
    .filter((d) => d.status !== "not_available")
    .sort((a, b) => a.due_at.localeCompare(b.due_at));

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/documents"
      title="Across all members: what is outstanding."
      line="One screen for every outstanding document, because chasing from five member pages is how things get forgotten."
      meta={<Pill tone={rows.length ? "wait" : "good"}>{rows.length} open</Pill>}
      rail={
        <RuleList
          items={[
            ["Chase count is a column", "Three chases then a call is a rule the screen can show, not a habit someone has to remember."],
            ["Overdue is a state", "It feeds the limitation note on the footprint automatically."],
            ["Every staff opening is logged", "Files open through expiring links, with a reason recorded."],
          ]}
        />
      }
    >
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse">
            <thead>
              <tr>
                <Th>Member</Th>
                <Th>Document</Th>
                <Th>Period</Th>
                <Th>Due</Th>
                <Th>Chases</Th>
                <Th>State</Th>
                <Th>Review / file</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => {
                const m = byMember.get(d.member_id);
                const late = d.status === "requested" && daysSince(d.due_at) > 0;
                return (
                  <tr key={d.id}>
                    <Td>
                      <Link href={`/admin/members/${m?.member_no ?? ""}`} className="text-pran-forest underline underline-offset-4">
                        {m?.full_name ?? "—"}
                      </Link>
                      <span className="block font-mono text-[11px] text-pran-forest/45">No. {m ? memberNo(m.member_no) : "—"}</span>
                    </Td>
                    <Td>
                      {d.label}
                      {d.storage_path && <a className="mt-1 block text-[11.5px] text-pran-forest underline underline-offset-4" href={`/api/admin/document/${d.id}/download`} target="_blank" rel="noreferrer">Open private file</a>}
                    </Td>
                    <Td className="text-pran-forest/65">{d.period}</Td>
                    <Td className={late ? "whitespace-nowrap text-rose-700" : "whitespace-nowrap"}>{date(d.due_at)}</Td>
                    <Td className="tabular-nums">{d.chases}</Td>
                    <Td>
                      <Pill tone={d.status === "received" ? "wait" : d.status === "rejected" ? "stop" : "neutral"}>{d.status}</Pill>
                    </Td>
                    <Td>
                      {d.status === "received" && d.storage_path ? <div className="flex min-w-[180px] flex-col gap-2">
                        <ActionForm endpoint="/api/admin/document/review" payload={{ documentId: d.id, status: "verified" }} label="Verify file" pendingLabel="Saving…" className="[&_button]:h-8 [&_button]:px-3 [&_button]:text-[11px]" />
                        <ActionForm endpoint="/api/admin/document/review" payload={{ documentId: d.id, status: "rejected" }} label="Request replacement" pendingLabel="Sending…" variant="quiet" fields={[{ name: "note", placeholder: "What needs correction?", required: true }]} className="[&_button]:h-8 [&_button]:px-3 [&_button]:text-[11px]" />
                      </div> : <span className="text-pran-forest/40">—</span>}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </AdminPage>
  );
}
