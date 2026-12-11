/**
 * The stage gate.
 *
 * A member moves through four stages. Each move needs two things: the member
 * submits the stage, and a person at PRAN approves it. Nothing else advances
 * the member, and there is no code path that skips an approval.
 *
 * This file is the single statement of the rule. Three things enforce it:
 *   1. every member page calls canOpenStage() before it renders any data;
 *   2. every write route calls canSubmitStage() / canApproveStage() on the server;
 *   3. the database refuses a stage change without a matching approval row
 *      (enforce_stage_gate() in the migration), and row-level security hides
 *      later-stage rows from a member who has not been approved into them.
 *
 * Changing the rule means changing all three. The tests in
 * scripts/verify-membership-gates.mjs fail if they disagree.
 */

import type { Stage, StageApproval, StageSubmission } from "./types";

export type { Stage, StageApproval, StageSubmission };

export const STAGE_ORDER: readonly Stage[] = [
  "intake",
  "documents",
  "footprint",
  "certificate",
] as const;

export interface StageMeta {
  stage: Stage;
  step: number;
  title: string;
  memberLine: string;
  adminLine: string;
  /** What the member has to have done before they can submit this stage. */
  submitRequirement: string;
}

export const STAGE_META: Record<Stage, StageMeta> = {
  intake: {
    stage: "intake",
    step: 1,
    title: "Tell us about your year",
    memberLine: "Your answers, in pieces. Rough answers are fine, and every field saves as you go.",
    adminLine: "Read it, then run the interview. Approve when you have what you need.",
    submitRequirement: "at least one answer",
  },
  documents: {
    stage: "documents",
    step: 2,
    title: "Your documents",
    memberLine: "Only what was asked for, with the period and a due date on each one.",
    adminLine: "Check each file. Anything that never arrives becomes a stated limitation.",
    submitRequirement: "every requested document received or marked unavailable",
  },
  footprint: {
    stage: "footprint",
    step: 3,
    title: "Your footprint for the year",
    memberLine: "Every line, its factor, its source and its date. Confirm the assumptions.",
    adminLine: "Re-perform the three largest lines, then publish. Publishing is an event.",
    submitRequirement: "every assumption confirmed or corrected",
  },
  certificate: {
    stage: "certificate",
    step: 4,
    title: "Your certificate",
    memberLine: "Issued once the pooled retirement is verified. Nothing exists before March 2027.",
    adminLine: "Generated from a passed three-record match. Never typed.",
    submitRequirement: "nothing: PRAN issues this one",
  },
};

export type GateCode =
  | "ok"
  | "not_signed_in"
  | "locked_stage"
  | "not_current_stage"
  | "already_submitted"
  | "nothing_submitted"
  | "not_next_stage"
  | "already_approved"
  | "final_stage"
  | "pran_issues_this_stage";

export type GateResult =
  | { ok: true; code: "ok" }
  | { ok: false; code: GateCode; reason: string };

const OK: GateResult = { ok: true, code: "ok" };

export function stageIndex(stage: Stage): number {
  return STAGE_ORDER.indexOf(stage);
}

export function nextStage(stage: Stage): Stage | null {
  const i = stageIndex(stage);
  return i >= 0 && i < STAGE_ORDER.length - 1 ? STAGE_ORDER[i + 1] : null;
}

/**
 * The member's current stage is the furthest stage an approval has opened.
 * It is derived, never stored as a choice: an approval row is the only thing
 * that can move it.
 */
export function currentStage(approvals: StageApproval[]): Stage {
  let stage: Stage = STAGE_ORDER[0];
  for (const s of STAGE_ORDER) {
    if (approvals.some((a) => a.to_stage === s)) stage = s;
  }
  return stage;
}

/** Stages the member has been approved into. Everything above is closed. */
export function openStages(memberStage: Stage): Stage[] {
  return STAGE_ORDER.filter((s) => stageIndex(s) <= stageIndex(memberStage));
}

export function isSubmitted(stage: Stage, submissions: StageSubmission[]): boolean {
  return submissions.some((s) => s.stage === stage);
}

/** The gate every member page runs before it renders a row of data. */
export function canOpenStage(required: Stage, memberStage: Stage): GateResult {
  if (stageIndex(required) <= stageIndex(memberStage)) return OK;
  return {
    ok: false,
    code: "locked_stage",
    reason:
      "This page opens after PRAN approves the step before it. Nothing is wrong with your account.",
  };
}

export interface SubmitContext {
  memberStage: Stage;
  submissions: StageSubmission[];
  /** Stage-specific readiness, computed by the caller from real rows. */
  ready: { ok: true } | { ok: false; reason: string };
}

export function canSubmitStage(stage: Stage, ctx: SubmitContext): GateResult {
  if (stage === "certificate") {
    return {
      ok: false,
      code: "pran_issues_this_stage",
      reason: "PRAN issues the certificate. There is nothing for a member to submit here.",
    };
  }
  if (stageIndex(stage) > stageIndex(ctx.memberStage)) {
    return { ok: false, code: "locked_stage", reason: "That step is not open yet." };
  }
  if (stageIndex(stage) < stageIndex(ctx.memberStage)) {
    return {
      ok: false,
      code: "not_current_stage",
      reason: "That step is already done and approved.",
    };
  }
  if (isSubmitted(stage, ctx.submissions)) {
    return {
      ok: false,
      code: "already_submitted",
      reason: "This step is with PRAN for approval.",
    };
  }
  if (!ctx.ready.ok) {
    return { ok: false, code: "nothing_submitted", reason: ctx.ready.reason };
  }
  return OK;
}

export interface ApproveContext {
  memberStage: Stage;
  submissions: StageSubmission[];
  approvals: StageApproval[];
}

export function canApproveStage(toStage: Stage, ctx: ApproveContext): GateResult {
  const expected = nextStage(ctx.memberStage);
  if (!expected) {
    return { ok: false, code: "final_stage", reason: "There is no stage after this one." };
  }
  if (toStage !== expected) {
    return {
      ok: false,
      code: "not_next_stage",
      reason: `The only approval available is ${STAGE_META[expected].title.toLowerCase()}. Stages cannot be skipped.`,
    };
  }
  if (ctx.approvals.some((a) => a.to_stage === toStage)) {
    return { ok: false, code: "already_approved", reason: "That approval already exists." };
  }
  if (!isSubmitted(ctx.memberStage, ctx.submissions)) {
    return {
      ok: false,
      code: "nothing_submitted",
      reason: "The member has not submitted this step yet.",
    };
  }
  return OK;
}

/** What the member's page says about a stage, from records only. */
export type StageStatus = "open" | "submitted" | "approved" | "locked";

export function stageStatus(
  stage: Stage,
  memberStage: Stage,
  submissions: StageSubmission[],
  approvals: StageApproval[],
): StageStatus {
  // A stage is approved when an approval has moved the member past it.
  if (approvals.some((a) => a.from_stage === stage)) return "approved";
  if (isSubmitted(stage, submissions)) return "submitted";
  if (stageIndex(stage) === stageIndex(memberStage)) return "open";
  return "locked";
}
