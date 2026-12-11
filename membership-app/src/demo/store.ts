"use client";

/**
 * The demo backend: the same functions as the real one, answered from a bundled
 * sample dataset in the browser. Nothing here talks to a network, and nothing
 * here is imported by the uploadable build: the demo is compiled in only when
 * the demo flag is set at build time.
 */

import { DEMO } from "./data";
import type { AdminLedger, Answer, AssumptionRow, DocumentRow, Line, MemberRow, StaffRow } from "@/lib/data-live";
import type { Approval, Stage, Submission } from "@/lib/gate";

const VIEW_KEY = "pran-demo-view";
const STATE_KEY = "pran-demo-state";

interface State {
  view: "member" | "staff";
  submissions: Submission[];
  approvals: Approval[];
  assumptions: Array<{ id: string; status: "open" | "confirmed" | "corrected"; confirmed_at: string | null }>;
  answers: Record<string, string>;
  documents: Record<string, DocumentRow["status"]>;
  submittedStages: string[];
}

function fresh(): State {
  return {
    view: (typeof localStorage !== "undefined" && (localStorage.getItem(VIEW_KEY) as State["view"])) || "member",
    submissions: [...DEMO.submissions],
    approvals: [...DEMO.approvals],
    assumptions: DEMO.ledger.assumptions.map((a) => ({ id: a.id, status: a.status, confirmed_at: a.confirmed_at })),
    answers: Object.fromEntries(DEMO.intake.map((q) => [q.question_code, q.value_text])),
    documents: Object.fromEntries(DEMO.documents.map((d) => [d.id, d.status])) as Record<string, DocumentRow["status"]>,
    submittedStages: [],
  };
}

function read(): State {
  if (typeof localStorage === "undefined") return fresh();
  const raw = localStorage.getItem(STATE_KEY);
  if (!raw) {
    const s = fresh();
    write(s);
    return s;
  }
  try {
    return { ...fresh(), ...(JSON.parse(raw) as State) };
  } catch {
    return fresh();
  }
}

function write(s: State): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(STATE_KEY, JSON.stringify(s));
  localStorage.setItem(VIEW_KEY, s.view);
}

export function demoView(): "member" | "staff" {
  return read().view;
}

export function setDemoView(view: "member" | "staff"): void {
  const s = read();
  s.view = view;
  write(s);
}

export function resetDemo(): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(STATE_KEY);
}

export async function signedInEmail(): Promise<string | null> {
  return demoView() === "staff" ? DEMO.staff.email : DEMO.me.email;
}

export async function signOut(): Promise<void> {
  resetDemo();
}

export async function sendMagicLink(): Promise<void> {
  /* Nothing to send: the demo has no email. The sign-in page does not reach here. */
}

/** An admin address is always the staff side, whichever view was last used. */
function onAdminPath(): boolean {
  return typeof window !== "undefined" && window.location.pathname.startsWith("/admin");
}

export async function myMember(): Promise<MemberRow | null> {
  if (demoView() === "staff" || onAdminPath()) return null;
  const s = read();
  return { ...DEMO.me, stage: currentStage(s) };
}

export async function myStaff(): Promise<StaffRow | null> {
  return demoView() === "staff" || onAdminPath() ? DEMO.staff : null;
}

function currentStage(s: State): Stage {
  let stage: Stage = "intake";
  for (const x of ["intake", "documents", "footprint", "certificate"] as Stage[]) {
    if (s.approvals.some((a) => a.to_stage === x)) stage = x;
  }
  return stage;
}

export async function stageState(_memberId: string) {
  const s = read();
  return { stage: currentStage(s), submissions: s.submissions, approvals: s.approvals };
}

export async function intake(): Promise<{ id: string; status: string; answers: Answer[] } | null> {
  const s = read();
  return {
    id: "demo-intake",
    status: s.submissions.some((x) => x.stage === "intake") ? "submitted" : "draft",
    answers: DEMO.intake.map((q) => ({ ...q, value_text: s.answers[q.question_code] ?? null })),
  };
}

export async function saveAnswer(_intakeId: string, code: string, value: string): Promise<void> {
  const s = read();
  s.answers[code] = value;
  write(s);
}

export async function documents(): Promise<DocumentRow[]> {
  const s = read();
  return DEMO.documents.map((d) => ({ ...d, status: s.documents[d.id] ?? d.status }));
}

export async function markUnavailable(id: string): Promise<void> {
  const s = read();
  s.documents[id] = "not_available";
  write(s);
}

export async function submitStage(memberId: string, stage: "intake" | "documents" | "footprint"): Promise<void> {
  const s = read();
  if (currentStage(s) !== stage) throw new Error("That step is not open.");
  if (stage === "footprint") {
    const open = s.assumptions.filter((a) => a.status === "open").length;
    if (open > 0) throw new Error(`${open} assumption${open === 1 ? "" : "s"} still to confirm.`);
  }
  s.submissions = [...s.submissions, { stage, submitted_at: new Date().toISOString() }];
  write(s);
  void memberId;
}

export async function ledger() {
  const s = read();
  return {
    ...DEMO.ledger,
    lines: DEMO.ledger.lines as Line[],
    assumptions: DEMO.ledger.assumptions.map((a) => {
      const live = s.assumptions.find((x) => x.id === a.id);
      return { ...a, status: live?.status ?? a.status, confirmed_at: live?.confirmed_at ?? a.confirmed_at } as AssumptionRow;
    }),
  };
}

export async function confirmAssumption(id: string, action: "confirmed" | "corrected"): Promise<void> {
  const s = read();
  const row = s.assumptions.find((a) => a.id === id);
  if (row) {
    row.status = action;
    row.confirmed_at = new Date().toISOString();
  }
  write(s);
}

export async function setRecognition(_memberId: string, _value: "private" | "public"): Promise<void> {
  /* Recognition is theirs; the demo shows the current choice and does not store a change. */
}

export async function poolNote() {
  return { quarter: "Q3 FY2026-27", text: DEMO.pool.note, published_at: "2026-12-10T10:00:00+05:30" };
}

export async function poolTotal(): Promise<number> {
  return DEMO.pool.total;
}

export async function allMembers(): Promise<MemberRow[]> {
  return [
    { ...DEMO.me, stage: currentStage(read()) },
    ...DEMO.others.map((o) => ({
      ...DEMO.me,
      id: o.id,
      member_no: o.member_no,
      full_name: o.full_name,
      stage: o.stage,
      email: `${o.full_name.split(" ")[0].toLowerCase()}@example.com`,
    })),
  ];
}

export async function pendingApprovals() {
  const s = read();
  const me = await myMember();
  const rows = [] as Array<{ member: MemberRow; fromStage: Stage; toStage: Stage | null; submittedAt: string }>;
  const next = (st: Stage): Stage | null =>
    st === "intake" ? "documents" : st === "documents" ? "footprint" : st === "footprint" ? "certificate" : null;
  if (me) {
    const submitted = s.submissions.find((x) => x.stage === currentStage(s));
    if (submitted) {
      rows.push({ member: me, fromStage: currentStage(s), toStage: next(currentStage(s)), submittedAt: submitted.submitted_at });
    }
  }
  for (const o of DEMO.others) {
    rows.push({
      member: { ...DEMO.me, id: o.id, member_no: o.member_no, full_name: o.full_name, stage: o.stage },
      fromStage: o.stage,
      toStage: next(o.stage),
      submittedAt: o.stage === "documents" ? "2026-12-10T18:12:00+05:30" : "2026-12-09T21:05:00+05:30",
    });
  }
  return rows;
}

export async function approve(memberId: string, toStage: Stage): Promise<void> {
  const s = read();
  const from = currentStage(s);
  if (memberId === DEMO.me.id) {
    s.approvals = [...s.approvals, { from_stage: from, to_stage: toStage, approved_at: new Date().toISOString() }];
  }
  write(s);
}

export async function payments(_memberId: string) {
  return [{ id: "p-1", amount_inr: 175000, received_on: "2026-11-13", reference: "NEFT/AXIS/20261113/220413", method: "neft", kind: "joining" }];
}

export async function requests() {
  return [
    { id: "r-1", name: "Sanya Bhatia", email: "sanya@example.com", city: "Gurugram", plan_interest: "two", decision: "pending", mail_state: "sent", created_at: "2026-12-04T11:20:00+05:30" },
    { id: "r-2", name: "Dev Anand Rao", email: "dev@example.com", city: "Hyderabad", plan_interest: "undecided", decision: "pending", mail_state: "failed", created_at: "2026-12-06T09:02:00+05:30" },
  ];
}

export async function adminLedgers(): Promise<AdminLedger[]> {
  const led = await ledger();
  return [{ ...led, member_id: DEMO.me.id }];
}
