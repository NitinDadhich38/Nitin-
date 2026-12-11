/**
 * The stage gate, client side.
 *
 * This is the same rule as the Node build, and it is here only so the member
 * sees a clear "this page opens later" instead of an empty page. The rule that
 * actually holds is in Postgres: a member cannot change their own stage, and
 * only a staff row can insert an approval.
 */

export const STAGES = ["intake", "documents", "footprint", "certificate"] as const;
export type Stage = (typeof STAGES)[number];

export interface Approval {
  from_stage: Stage;
  to_stage: Stage;
  approved_at: string;
}

export interface Submission {
  stage: Stage;
  submitted_at: string;
}

export const STAGE_META: Record<Stage, { step: number; title: string; line: string }> = {
  intake: {
    step: 1,
    title: "Tell us about your year",
    line: "In pieces, over days. Rough answers are fine.",
  },
  documents: {
    step: 2,
    title: "Your documents",
    line: "Only what PRAN asked for, with the period and a due date.",
  },
  footprint: {
    step: 3,
    title: "Your footprint for the year",
    line: "Every line, its factor and its source, and the assumptions to confirm.",
  },
  certificate: {
    step: 4,
    title: "Your certificate",
    line: "Issued after the March retirement, when the three records agree.",
  },
};

export function stageIndex(s: Stage): number {
  return STAGES.indexOf(s);
}

export function currentStage(approvals: Approval[]): Stage {
  let stage: Stage = "intake";
  for (const s of STAGES) if (approvals.some((a) => a.to_stage === s)) stage = s;
  return stage;
}

export function nextStage(s: Stage): Stage | null {
  const i = stageIndex(s);
  return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1] : null;
}

export function canOpen(required: Stage, memberStage: Stage): boolean {
  return stageIndex(required) <= stageIndex(memberStage);
}

export type StageStatus = "open" | "submitted" | "approved" | "locked";

export function statusOf(stage: Stage, memberStage: Stage, subs: Submission[], apps: Approval[]): StageStatus {
  if (apps.some((a) => a.from_stage === stage)) return "approved";
  if (subs.some((s) => s.stage === stage)) return "submitted";
  if (stageIndex(stage) === stageIndex(memberStage)) return "open";
  return "locked";
}
