import { PersonalInvitation } from "@/components/admin/personal-invitation";
import type { Metadata } from "next";

import { AdminPage } from "@/components/admin/admin-page";
import { RequestsBoard } from "@/components/admin/requests-board";
import { Pill, RuleList } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Requests", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  const ctx = await getStaffContext();
  const [reqs, members] = await Promise.all([store.requests(), store.listMembers()]);

  const memberByEmail = new Map(members.map((m) => [m.email.toLowerCase(), m.member_no]));
  const items = await Promise.all(
    reqs.map(async (req) => ({
      req,
      convertedMemberNo: memberByEmail.get(req.email.toLowerCase()) ?? null,
      messages: await store.messagesForRequest(req.id),
    })),
  );

  const pendingCount = reqs.filter((r) => r.decision === "pending").length;
  const referralPending = reqs.filter((r) => r.decision === "pending" && Boolean(r.invited_by?.trim())).length;

  return (
    <AdminPage
      ctx={ctx}
      active="/admin/requests"
      title="Membership requests"
      line="Sorted with referred requests first. Accept a request to coordinate the membership fee via WhatsApp or email; record payment only after the funds arrive."
      meta={
        <div className="flex flex-wrap gap-2">
          <Pill tone={pendingCount ? "wait" : "good"}>{pendingCount} under review</Pill>
          <Pill tone="good">{referralPending} referred waiting</Pill>
        </div>
      }
      rail={
        <RuleList
          items={[
            ["Referrals first", "Pending requests with a named referrer sit at the top of the queue."],
            ["Status page", "Requesters only ever see Under review, Accepted (with WhatsApp/email coordination), or Rejected."],
            ["No online payment", "Coordinate the fee on WhatsApp or email, then record the manual transfer to open their account."],
          ]}
        />
      }
    >
      <PersonalInvitation sender={ctx.staff.name} />
      <RequestsBoard items={items} />
    </AdminPage>
  );
}
