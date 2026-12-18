import type { Metadata } from "next";

import { AddMemberForm } from "@/components/admin/add-member-form";
import { AdminPage } from "@/components/admin/admin-page";
import { RuleList } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Add a member", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function NewMemberPage({
  searchParams,
}: {
  searchParams: Promise<{ requestId?: string }>;
}) {
  const ctx = await getStaffContext();
  const [allRequests, members] = await Promise.all([store.requests(), store.listMembers()]);
  const memberEmails = new Set(members.map((m) => m.email.toLowerCase()));
  const waitingRequests = allRequests
    .filter((r) => r.decision === "accepted" && !memberEmails.has(r.email.toLowerCase()))
    .sort((a, b) => {
      if (a.decision !== b.decision) return a.decision === "accepted" ? -1 : 1;
      return 0;
    });

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/members/new"
      title="Add a member"
      line="Only after the money is in the bank. The payment is part of this action, so no member can exist without it."
      rail={
        <RuleList
          items={[
            ["The number is issued, never typed", "A sequence issues it and the database enforces uniqueness."],
            ["An invitation goes out, not an invoice", "Money was already handled by a person."],
            ["Intake opens immediately", "Once created, the member signs in to complete the 5-part pre-interview details."],
          ]}
        />
      }
    >
      <AddMemberForm requests={waitingRequests} initialRequestId={(await searchParams).requestId ?? null} />
    </AdminPage>
  );
}
