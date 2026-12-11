import type { Metadata } from "next";

import { AdminPage } from "@/components/admin/admin-page";
import { ActionForm } from "@/components/membership/action-form";
import { Panel, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Add a member", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function NewMemberPage() {
  const ctx = await getStaffContext();
  const requests = (await store.requests()).filter((r) => r.decision === "pending");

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
            ["Nothing is emailed to the requester", "What an undecided person hears is a decision you have not made yet."],
          ]}
        />
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel>
          <SectionLabel>Member and payment, in one action</SectionLabel>
          <div className="mt-3">
            <ActionForm
              endpoint="/api/admin/member"
              label="Create the member"
              fields={[
                { name: "fullName", placeholder: "Full name", required: true },
                { name: "email", placeholder: "Email for the invitation", required: true },
                { name: "phone", placeholder: "Phone with country code" },
                { name: "city", placeholder: "City" },
                { name: "amount", placeholder: "Amount received (₹)", type: "number", required: true },
                { name: "reserve", placeholder: "Reserve portion (₹)", type: "number", required: true },
                { name: "fee", placeholder: "Fee portion (₹)", type: "number", required: true },
                { name: "reference", placeholder: "Bank reference, copied exactly", required: true },
                { name: "receivedOn", placeholder: "Date received (YYYY-MM-DD)" },
              ]}
            />
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-pran-forest/50">
            Reserve and fee must add up to the amount. Preview amounts only: no fee is published anywhere on the site.
          </p>
        </Panel>

        <Panel>
          <SectionLabel>Requests waiting</SectionLabel>
          <ul className="mt-3 space-y-2">
            {requests.map((r) => (
              <li key={r.id} className="rounded-lg border border-pran-forest/10 px-3 py-2">
                <p className="text-[13.5px] font-medium text-pran-forest">{r.name}</p>
                <p className="text-[12px] text-pran-forest/55">
                  {r.city ?? "No city"} · {r.plan_interest} · {r.invited_by ? `put forward by ${r.invited_by}` : "no referrer"}
                </p>
                {r.mail_state === "failed" && (
                  <p className="mt-1 text-[11.5px] font-medium text-amber-700">Confirmation email failed. The request is stored.</p>
                )}
                <div className="mt-2">
                  <ActionForm
                    endpoint="/api/admin/request"
                    payload={{ requestId: r.id, decision: "declined" }}
                    label="Decline"
                    variant="quiet"
                    className="[&_button]:h-8 [&_button]:px-3 [&_button]:text-[12px]"
                  />
                </div>
              </li>
            ))}
            {requests.length === 0 && <li className="text-[13px] text-pran-forest/50">Nothing waiting.</li>}
          </ul>
        </Panel>
      </div>
    </AdminPage>
  );
}
