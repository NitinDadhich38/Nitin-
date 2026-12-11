/**
 * Page-level access. Every member page and every admin page starts with one of
 * these, so a missing check is visible in the file rather than hidden in a
 * component.
 */

import { redirect } from "next/navigation";

import * as store from "./local-store";
import { currentStage, type GateResult, canOpenStage } from "./stages";
import type { Stage } from "./types";
import { getSession } from "./session";

export interface MemberContext {
  member: store.Db["members"][number];
  stage: Stage;
  submissions: store.Db["submissions"];
  approvals: store.Db["approvals"];
  status: string;
}

export async function getMemberContext(): Promise<MemberContext> {
  const session = getSession();
  if (!session || session.kind !== "member") redirect("/membership/sign-in?next=/membership/account");
  const member = await store.memberById(session.memberId);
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
  const session = getSession();
  if (!session || session.kind !== "staff") redirect("/membership/sign-in?next=/admin/board");
  const staff = await store.staffById(session.staffId);
  if (!staff || !staff.active) redirect("/membership/sign-in?next=/admin/board");
  return { staff };
}

export { currentStage };
