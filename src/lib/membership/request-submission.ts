import { clean, mailTeam } from "@/lib/membership-mail";
import { demoMode } from "@/lib/membership/session";
import * as store from "@/lib/membership/store";
import type { MemberRequest } from "@/lib/membership/types";

export interface SubmitRequestInput {
  origin: string;
  name: string;
  email: string;
  phone: string;
  city: string | null;
  planInterest: MemberRequest["plan_interest"];
  contactPref: MemberRequest["contact_pref"];
  invitedBy: string | null;
  note: string | null;
}

const PLAN_LABELS: Record<MemberRequest["plan_interest"], string> = {
  one: "Household plan",
  two: "Household plan with private aviation",
  undecided: "Not sure yet",
};

/**
 * Stores the request first (so no enquiry is ever lost if email fails),
 * then attempts to notify PRAN and the requester with their status link.
 */
export async function submitMembershipRequest(input: SubmitRequestInput) {
  const name = clean(input.name);
  const email = input.email.trim().toLowerCase();
  const phone = clean(input.phone);
  const city = input.city ? clean(input.city) : null;
  const invitedBy = input.invitedBy ? clean(input.invitedBy) : null;
  const note = input.note ? clean(input.note) : null;

  const saved = await store.createRequest({
    name,
    email,
    phone,
    city,
    plan_interest: input.planInterest,
    contact_pref: input.contactPref,
    invited_by: invitedBy,
    note,
    mail_state: "failed",
  });

  const statusUrl = `${input.origin}/membership/request/status?token=${encodeURIComponent(saved.status_token)}`;
  const refCode = `REQ-${saved.id.slice(-6).toUpperCase()}`;

  // Local preview must never send sample requests to real inboxes. Keep the
  // request and its status link fully testable in the local store instead.
  if (demoMode()) {
    return {
      request: saved,
      refCode,
      statusUrl,
      mailState: "failed" as const,
    };
  }

  let sent = false;
  try {
    sent = await mailTeam({
      subject: `[PRAN Membership]${invitedBy ? " [Referral]" : ""} Request: ${name}`,
      replyTo: email,
      text: [
        `Reference: ${refCode}`,
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${phone || "-"}`,
        `City: ${city ?? "-"}`,
        `Plan of interest: ${PLAN_LABELS[input.planInterest]}`,
        `Prefers: ${input.contactPref}`,
        `Referred / invited by: ${invitedBy ?? "-"}`,
        `Status link: ${statusUrl}`,
        "",
        note ?? "(no note)",
      ].join("\n"),
      confirmTo: email,
      confirmSubject: `Your PRAN Membership request (${refCode})`,
      confirmText: [
        `Hello ${name},`,
        "",
        "Thank you. We have your request for PRAN Membership. A person from PRAN will review it and reply personally on the channel you chose.",
        "Nothing is charged by sending this request.",
        "",
        `Reference: ${refCode}`,
        `Check your request status anytime: ${statusUrl}`,
        "",
        "PRAN",
        "https://pranglobal.com",
      ].join("\n"),
    });
  } catch (err) {
    console.error("[membership-request] mail delivery failed:", err);
    sent = false;
  }

  if (sent) {
    await store.updateRequestMailState(saved.id, "sent");
  }

  return {
    request: saved,
    refCode,
    statusUrl,
    mailState: sent ? ("sent" as const) : ("failed" as const),
  };
}
