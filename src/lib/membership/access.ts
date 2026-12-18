/**
 * Page-level access. Every member page and every admin page starts with one of
 * these, so a missing check is visible in the file rather than hidden in a
 * component.
 */

import { redirect } from "next/navigation";

import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

import * as store from "./store";
import { currentStage, type GateResult, canOpenStage } from "./stages";
import type { Stage } from "./types";
import { demoMode, getSession } from "./session";

export interface MemberContext {
  member: store.Db["members"][number];
  stage: Stage;
  submissions: store.Db["submissions"];
  approvals: store.Db["approvals"];
  status: string;
}

/** Who is signed in, in whichever backend is answering. */
async function currentMemberId(): Promise<string | null> {
  if (demoMode()) {
    const session = await getSession();
    return session?.kind === "member" ? session.memberId : null;
  }
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const member = await store.memberByUserId(user.id);
  return member?.id ?? null;
}

async function currentStaffId(): Promise<string | null> {
  if (demoMode()) {
    const session = await getSession();
    return session?.kind === "staff" ? session.staffId : null;
  }
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const staff = await store.staffByUserId(user.id);
  return staff?.id ?? null;
}

export async function getMemberContext(): Promise<MemberContext> {
  const memberId = await currentMemberId();
  if (!memberId) redirect("/membership/sign-in?next=/membership/account");
  const member = await store.memberById(memberId);
  if (!member) redirect("/membership/sign-in");
  const state = await store.stageState(member.id);
  const status = await store.deriveStatus(member.id);
  return {
    member,
    stage: state.stage,
    submissions: state.submissions,
    approvals: state.approvals,
    status,
  };
}

/** The gate. Returns null when the member may see the stage, or the reason not. */
export function guardStage(ctx: MemberContext, required: Stage): GateResult {
  return canOpenStage(required, ctx.stage);
}

export interface StaffContext {
  staff: store.Db["staff"][number];
}

export async function getStaffContext(): Promise<StaffContext> {
  const staffId = await currentStaffId();
  if (!staffId) {
    // If a signed-in member attempts to open an admin URL, send them back to their own account.
    const memberId = await currentMemberId();
    if (memberId) redirect("/membership/account");
    redirect("/admin/sign-in");
  }
  const staff = await store.staffById(staffId);
  if (!staff || !staff.active) redirect("/admin/sign-in");
  return { staff };
}

export { currentStage };
