import type { MemberRequest } from "./types";

/**
 * Referral-priority ordering: pending requests first, referred requests
 * (non-empty `invited_by`) at the top of each group, then newest first.
 */
export function sortRequestsReferralFirst(list: MemberRequest[]): MemberRequest[] {
  const decisionRank: Record<MemberRequest["decision"], number> = {
    pending: 0,
    accepted: 1,
    declined: 2,
  };
  return list.slice().sort((a, b) => {
    const dDiff = decisionRank[a.decision] - decisionRank[b.decision];
    if (dDiff !== 0) return dDiff;
    const aRef = Boolean(a.invited_by && a.invited_by.trim());
    const bRef = Boolean(b.invited_by && b.invited_by.trim());
    if (aRef !== bRef) return aRef ? -1 : 1;
    return b.created_at.localeCompare(a.created_at);
  });
}

export function planInterestLabel(plan: MemberRequest["plan_interest"]): string {
  if (plan === "one") return "Plan One (Household)";
  if (plan === "two") return "Plan Two (With private aviation)";
  return "Undecided";
}

export function contactPrefLabel(pref: MemberRequest["contact_pref"]): string {
  if (pref === "whatsapp") return "WhatsApp";
  if (pref === "call") return "Phone call";
  return "Email";
}
