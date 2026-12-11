/**
 * Shared plumbing for the membership API routes.
 *
 * Every route starts by resolving the session to a row, and every member route
 * re-derives the stage from approvals before it touches anything. The client
 * cannot pass a stage, an owner or an approval in; it can only name the thing
 * it wants and the server decides whether it is allowed.
 */

import { NextResponse } from "next/server";

import * as store from "./local-store";
import { getSession } from "./session";
import { currentStage, type GateResult } from "./stages";

export function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status });
}

export function refusal(gate: GateResult, status = 403): NextResponse {
  if (gate.ok) return json({ error: "Unexpected state." }, 500);
  return json({ error: gate.reason, code: gate.code }, status);
}

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export interface MemberCaller {
  member: NonNullable<Awaited<ReturnType<typeof store.memberById>>>;
  stage: ReturnType<typeof currentStage>;
  submissions: Awaited<ReturnType<typeof store.stageState>>["submissions"];
  approvals: Awaited<ReturnType<typeof store.stageState>>["approvals"];
}

export async function memberCaller(): Promise<MemberCaller | NextResponse> {
  const session = getSession();
  if (!session || session.kind !== "member") {
    return json({ error: "Sign in to continue.", code: "not_signed_in" }, 401);
  }
  const member = await store.memberById(session.memberId);
  if (!member) return json({ error: "Sign in to continue.", code: "not_signed_in" }, 401);
  const state = await store.stageState(member.id);
  return { member, stage: state.stage, submissions: state.submissions, approvals: state.approvals };
}

export async function staffCaller(): Promise<{ staff: NonNullable<Awaited<ReturnType<typeof store.staffById>>> } | NextResponse> {
  const session = getSession();
  if (!session || session.kind !== "staff") {
    return json({ error: "Staff sign-in required.", code: "not_signed_in" }, 401);
  }
  const staff = await store.staffById(session.staffId);
  if (!staff || !staff.active) return json({ error: "Staff sign-in required.", code: "not_signed_in" }, 401);
  return { staff };
}
