import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { ClassChip, Panel, Pill, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import { dateTime, memberNo } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Intake answers", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function IntakeAdminPage({ params }: { params: Promise<{ no: string }> }) {
  const ctx = await getStaffContext();
  const member = await store.memberByNo(Number((await params).no));
  if (!member) notFound();
  const intake = await store.intake(member.id);

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members"
      title={`Intake, No. ${memberNo(member.member_no)}`}
      line="Read before the interview, never instead of it. The point of the form is that the call starts with context."
      meta={intake ? <Pill tone={intake.status === "submitted" ? "good" : "neutral"}>{intake.status}</Pill> : undefined}
      rail={
        <RuleList
          items={[
            ["Not editable here", "What the member wrote is what is stored. A correction is a new answer from them."],
            ["Recognition is theirs", "Visible on this screen, never changeable by staff."],
            ["Every answer is a default", "Until a document replaces it, an answer is a survey default and is marked as one."],
          ]}
        />
      }
    >
      {!intake ? (
        <Panel>
          <p className="text-[14px] text-pran-forest/70">No intake on file.</p>
        </Panel>
      ) : (
        <div className="space-y-4">
          {Array.from(new Set(intake.answers.map((a) => a.section))).map((section) => (
            <Panel key={section}>
              <SectionLabel>{section}</SectionLabel>
              <dl className="mt-3 space-y-3">
                {intake.answers
                  .filter((a) => a.section === section)
                  .map((a) => (
                    <div key={a.question_code} className="flex items-start gap-3">
                      <ClassChip value={a.data_class} />
                      <div className="min-w-0">
                        <dt className="text-[13px] text-pran-forest/60">{a.prompt}</dt>
                        <dd className="mt-0.5 text-[13.5px] leading-relaxed text-pran-forest">
                          {a.value || <span className="text-pran-forest/35">Skipped. Becomes an assumption.</span>}
                        </dd>
                      </div>
                    </div>
                  ))}
              </dl>
            </Panel>
          ))}
          {intake.submitted_at && (
            <p className="text-[12px] text-pran-forest/50">Submitted {dateTime(intake.submitted_at)}.</p>
          )}
        </div>
      )}
    </AdminPage>
  );
}
