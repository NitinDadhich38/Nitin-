import type { Metadata } from "next";

import { ActionForm } from "@/components/membership/action-form";
import { LockedStage } from "@/components/membership/locked-stage";
import { MemberPage } from "@/components/membership/member-page";
import { Panel, Pill, SectionLabel, Td, Th } from "@/components/membership/ui";
import { getMemberContext, guardStage } from "@/lib/membership/access";
import { STATE_COPY } from "@/lib/membership/copy";
import { date, daysSince } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { isSubmitted } from "@/lib/membership/stages";
import { DocumentUpload } from "@/components/membership/document-upload";

export const metadata: Metadata = { title: "Documents", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const DOC_PILL: Record<string, { tone: "good" | "wait" | "stop" | "neutral"; label: string }> = {
  verified: { tone: "good", label: "Checked" },
  received: { tone: "wait", label: "Received, being checked" },
  requested: { tone: "neutral", label: "Requested" },
  rejected: { tone: "stop", label: "Sent back" },
  not_available: { tone: "wait", label: "Unavailable, stated" },
};

export default async function DocumentsPage() {
  const ctx = await getMemberContext();
  const gate = guardStage(ctx, "documents");

  if (!gate.ok) {
    return (
      <MemberPage ctx={ctx} active="/membership/account/documents" title="Your documents">
        <LockedStage ctx={ctx} required="documents" gateReason={gate.reason} />
      </MemberPage>
    );
  }

  const docs = await store.documents(ctx.member.id);
  const submitted = isSubmitted("documents", ctx.submissions);
  const outstanding = docs.filter((d) => d.status === "requested" || d.status === "rejected");
  const readOnly = ctx.stage !== "documents" || (submitted && outstanding.length === 0);

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/documents"
      title="The documents PRAN asked for."
      line={STATE_COPY.documents.body}
      meta={<Pill tone={outstanding.length ? "wait" : "good"}>{outstanding.length ? `${outstanding.length} outstanding` : "All in"}</Pill>}
    >
      {submitted && (
        <Panel className="mb-5 border-amber-300 bg-amber-50">
          <SectionLabel className="text-amber-900/70">With PRAN</SectionLabel>
          <p className="mt-2 text-[14px] leading-relaxed text-amber-900">
            Sent on {date(ctx.submissions.find((s) => s.stage === "documents")?.submitted_at ?? null)}. PRAN checks
            each file; the footprint step opens when it is approved.
          </p>
        </Panel>
      )}

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse">
            <thead>
              <tr>
                <Th>Document</Th>
                <Th>Period</Th>
                <Th>Due</Th>
                <Th>State</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => {
                const pill = DOC_PILL[d.status] ?? DOC_PILL.requested;
                const late = (d.status === "requested" || d.status === "rejected") && daysSince(d.due_at) > 0;
                return (
                  <tr key={d.id}>
                    <Td>
                      <span className="font-medium text-pran-forest">{d.label}</span>
                      {d.note && <span className="mt-1 block text-[12.5px] leading-snug text-pran-forest/55">{d.note}</span>}
                      {d.chases > 0 && (
                        <span className="mt-1 block text-[11.5px] text-pran-forest/45">
                          Asked {d.chases} {d.chases === 1 ? "time" : "times"}
                        </span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-pran-forest/70">{d.period}</Td>
                    <Td className={late ? "whitespace-nowrap text-rose-700" : "whitespace-nowrap text-pran-forest/70"}>
                      {date(d.due_at)}
                    </Td>
                    <Td>
                      <Pill tone={pill.tone}>{pill.label}</Pill>
                    </Td>
                    <Td className="text-right">
                      {!submitted && !readOnly && (d.status === "requested" || d.status === "rejected") ? (
                        <div className="flex min-w-[160px] flex-col items-end gap-2">
                          <DocumentUpload documentId={d.id} />
                          {(d.status === "requested" || d.status === "rejected") && <ActionForm
                            endpoint="/api/membership/document"
                            payload={{ id: d.id }}
                            label="Cannot find it"
                            variant="quiet"
                            className="inline-block [&_button]:h-8 [&_button]:px-3 [&_button]:text-[12px]"
                          />}
                        </div>
                      ) : (
                        <span className="text-[12px] text-pran-forest/35">—</span>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel>
          <SectionLabel>Private file upload</SectionLabel>
          <p className="mt-2 text-[13.5px] leading-relaxed text-pran-forest/70">
            Bills come through this page into a private folder, never by email or WhatsApp, because both leave copies
            in places nobody controls. Cross out account numbers before you upload; nothing in the calculation needs
            them.
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-pran-forest/45">
            Upload PDF, JPEG or PNG files up to 10 MB against each requested item. Files stay in the private member folder; the email notification contains no copy.
          </p>
        </Panel>

        <Panel>
          <SectionLabel>The chase, and what happens if a document never comes</SectionLabel>
          <ol className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-pran-forest/75">
            <li>1. A request goes out with the period it covers and a due date.</li>
            <li>2. If it has not arrived in three days, PRAN asks again. Twice.</li>
            <li>3. Then a call, from your named contact.</li>
            <li>
              4. If it still has not come, it becomes a stated limitation on your footprint, and the margin widens to
              say so. It is not a guess and it is not your failure.
            </li>
          </ol>
        </Panel>
      </div>

      {!submitted && !readOnly && (
        <Panel className="mt-5">
          <SectionLabel>Send them to PRAN</SectionLabel>
          <p className="mt-2 max-w-[62ch] text-[13.5px] leading-relaxed text-pran-forest/70">
            {outstanding.length
              ? `${outstanding.length} still outstanding. Mark any you cannot find as unavailable first: a stated limitation is more honest than an estimate.`
              : "Everything requested has arrived or been marked unavailable. Sending hands the step to PRAN."}
          </p>
          <div className="mt-4">
            <ActionForm
              endpoint="/api/membership/submit"
              payload={{ stage: "documents" }}
              label="Send to PRAN"
              pendingLabel="Sending…"
            />
          </div>
        </Panel>
      )}
    </MemberPage>
  );
}
