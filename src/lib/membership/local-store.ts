/**
 * The local backend: one JSON file on disk, the same shapes as the SQL schema.
 *
 * It exists so the product can be looked at and used before there is a Supabase
 * project. It is not a database: no concurrency control beyond a single process,
 * no encryption at rest, and no row-level security. Every gate rule is enforced
 * here in code, and the migration enforces the same rules in SQL, so moving to
 * Supabase changes the storage and nothing else.
 *
 * The file lives at .local-membership/db.json and is gitignored.
 */

import fs from "node:fs";
import path from "node:path";

import { hydrate } from "./ledger";
import {
  canApproveStage,
  canSubmitStage,
  currentStage,
  nextStage,
  type GateResult,
} from "./stages";
import * as seed from "./seed";
import type {
  ActivityRow,
  Assumption,
  Certificate,
  DocumentRow,
  Intake,
  Ledger,
  Member,
  MemberRequest,
  Payment,
  PoolNote,
  StageApproval,
  StageSubmission,
  Staff,
  TimelineEvent,
} from "./types";

export interface Db {
  staff: Staff[];
  members: Member[];
  requests: MemberRequest[];
  payments: Payment[];
  submissions: StageSubmission[];
  approvals: StageApproval[];
  intakes: Intake[];
  documents: DocumentRow[];
  ledgers: Ledger[];
  timeline: TimelineEvent[];
  poolNotes: PoolNote[];
  pools: Array<{ fy: string; status: string; cut_off: string }>;
  certificates: Certificate[];
  activity: ActivityRow[];
  themes: Record<string, "removals" | "community" | "balanced">;
}

const DATA_DIR = path.join(process.cwd(), ".local-membership");
const DATA_FILE = path.join(DATA_DIR, "db.json");

function freshDb(): Db {
  return {
    staff: structuredClone(seed.STAFF),
    members: structuredClone(seed.MEMBERS),
    requests: structuredClone(seed.REQUESTS),
    payments: structuredClone(seed.PAYMENTS),
    submissions: structuredClone(seed.STAGE_SUBMISSIONS),
    approvals: structuredClone(seed.STAGE_APPROVALS),
    intakes: structuredClone(seed.INTAKES),
    documents: structuredClone(seed.DOCUMENTS),
    ledgers: structuredClone(seed.LEDGERS),
    timeline: structuredClone(seed.TIMELINE),
    poolNotes: structuredClone(seed.POOL_NOTES),
    pools: structuredClone(seed.POOLS).map((p) => ({ fy: p.fy, status: p.status, cut_off: p.cut_off })),
    certificates: structuredClone(seed.CERTIFICATES),
    activity: structuredClone(seed.ACTIVITY),
    themes: { "m-001": "removals", "m-002": "balanced", "m-003": "balanced" },
  };
}

function read(): Db {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    return JSON.parse(raw) as Db;
  } catch {
    const db = freshDb();
    write(db);
    return db;
  }
}

function write(db: Db): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf8");
}

export function resetLocalData(): void {
  write(freshDb());
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function logActivity(db: Db, actor: string, memberNo: number | null, action: string, detail: string): void {
  db.activity.unshift({ id: newId("act"), at: nowIso(), actor, member_no: memberNo, action, detail });
}

function logTimeline(db: Db, memberId: string, kind: string, text: string, visible = true): void {
  db.timeline.push({ id: newId("tl"), member_id: memberId, at: nowIso(), kind, text, visible_to_member: visible });
}

/* ─────────────────────────── reads ─────────────────────────── */

export async function listMembers(): Promise<Member[]> {
  return read().members.slice().sort((a, b) => a.member_no - b.member_no);
}

export async function memberById(id: string): Promise<Member | null> {
  return read().members.find((m) => m.id === id) ?? null;
}

export async function memberByNo(no: number): Promise<Member | null> {
  return read().members.find((m) => m.member_no === no) ?? null;
}

export async function memberByEmail(email: string): Promise<Member | null> {
  const target = email.trim().toLowerCase();
  return read().members.find((m) => m.email.toLowerCase() === target) ?? null;
}

/** Only meaningful with Supabase: the local preview has no auth users. */
export async function memberByUserId(_userId: string): Promise<Member | null> {
  return null;
}

export async function staffByUserId(_userId: string): Promise<Staff | null> {
  return null;
}

export async function staffList(): Promise<Staff[]> {
  return read().staff.filter((s) => s.active);
}

export async function staffByEmail(email: string): Promise<Staff | null> {
  const target = email.trim().toLowerCase();
  return read().staff.find((s) => s.email.toLowerCase() === target && s.active) ?? null;
}

export async function staffById(id: string): Promise<Staff | null> {
  return read().staff.find((s) => s.id === id) ?? null;
}

export interface StageState {
  stage: Member["status"] extends never ? never : ReturnType<typeof currentStage>;
  submissions: StageSubmission[];
  approvals: StageApproval[];
}

export async function stageState(memberId: string) {
  const db = read();
  const submissions = db.submissions.filter((s) => s.member_id === memberId);
  const approvals = db.approvals.filter((a) => a.member_id === memberId);
  return { stage: currentStage(approvals), submissions, approvals };
}

export async function intake(memberId: string): Promise<Intake | null> {
  return read().intakes.find((i) => i.member_id === memberId) ?? null;
}

export async function documents(memberId: string): Promise<DocumentRow[]> {
  return read().documents.filter((d) => d.member_id === memberId);
}

export async function payments(memberId: string): Promise<Payment[]> {
  return read().payments
    .filter((p) => p.member_id === memberId)
    .sort((a, b) => b.received_on.localeCompare(a.received_on));
}

export async function timeline(memberId: string): Promise<TimelineEvent[]> {
  return read()
    .timeline.filter((t) => t.member_id === memberId && t.visible_to_member)
    .sort((a, b) => b.at.localeCompare(a.at));
}

export async function ledgerFor(memberId: string): Promise<Ledger | null> {
  const db = read();
  const published = db.ledgers
    .filter((l) => l.member_id === memberId && (l.status === "published" || l.status === "superseded"))
    .sort((a, b) => b.version - a.version);
  return published[0] ? hydrate(published[0]) : null;
}

export async function ledgerById(id: string): Promise<Ledger | null> {
  const l = read().ledgers.find((x) => x.id === id);
  return l ? hydrate(l) : null;
}

export async function allLedgers(): Promise<Ledger[]> {
  return read().ledgers.map(hydrate);
}

export async function requests(): Promise<MemberRequest[]> {
  return read().requests.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function activity(): Promise<ActivityRow[]> {
  return read().activity.slice(0, 60);
}

export async function allDocuments(): Promise<DocumentRow[]> {
  return read().documents;
}

export async function certificates(): Promise<Certificate[]> {
  return read().certificates;
}

export async function poolNote(fy: string): Promise<PoolNote | null> {
  return read().poolNotes.find((n) => n.fy === fy) ?? null;
}

export interface PoolView {
  fy: string;
  status: string;
  cut_off: string;
  total_tco2e: number;
  reserve_inr: number;
  included: Array<{ member: Member; ledger: Ledger; tco2e: number; theme: string }>;
  excluded: Array<{ member: Member; reason: string }>;
}

/**
 * The pool is computed, never typed: it is the sum of published Ledgers whose
 * assumptions are all confirmed. A member without that cannot be in it.
 */
export async function pool(fy: string): Promise<PoolView> {
  const db = read();
  const meta = db.pools.find((p) => p.fy === fy) ?? { fy, status: "open", cut_off: "2027-03-01" };
  const included: PoolView["included"] = [];
  const excluded: PoolView["excluded"] = [];

  for (const member of db.members) {
    const ledgers = db.ledgers.filter(
      (l) => l.member_id === member.id && l.status === "published",
    );
    const latest = ledgers.sort((a, b) => b.version - a.version)[0];
    if (!latest) {
      excluded.push({ member, reason: "No published footprint yet." });
      continue;
    }
    const hydrated = hydrate(latest);
    if (hydrated.assumptions.some((a) => a.status === "open")) {
      excluded.push({ member, reason: "The member has not confirmed every assumption." });
      continue;
    }
    included.push({
      member,
      ledger: hydrated,
      tco2e: hydrated.credit_need_tco2e,
      theme: db.themes[member.id] ?? "balanced",
    });
  }

  const total = Math.round(included.reduce((s, i) => s + i.tco2e, 0) * 1000) / 1000;
  const reserve = db.payments
    .filter((p) => !p.reverses_payment_id)
    .reduce((s, p) => s + p.reserve_portion, 0);

  return { fy, status: meta.status, cut_off: meta.cut_off, total_tco2e: total, reserve_inr: reserve, included, excluded };
}

export async function themeFor(memberId: string): Promise<string> {
  return read().themes[memberId] ?? "balanced";
}

/** Status is derived from events. Nobody chooses it from a dropdown. */
export async function deriveStatus(memberId: string): Promise<Member["status"]> {
  const db = read();
  const cert = db.certificates.find((c) => c.member_id === memberId && c.status === "issued");
  if (cert) return "certified";
  const approvals = db.approvals.filter((a) => a.member_id === memberId);
  const stage = currentStage(approvals);
  const ledgers = db.ledgers
    .filter((l) => l.member_id === memberId && l.status === "published")
    .sort((a, b) => b.version - a.version);
  const latest = ledgers[0];
  if (latest) {
    const hydrated = hydrate(latest);
    if (!hydrated.assumptions.some((a) => a.status === "open")) return "in_pool";
    return "footprint";
  }
  if (stage !== "intake") return "documents";
  const intakeRow = db.intakes.find((i) => i.member_id === memberId);
  if (intakeRow?.status === "submitted") return "intake";
  return "open";
}

/* ─────────────────────────── the gate ─────────────────────────── */

export interface Readiness {
  ok: boolean;
  reason: string;
}

/** What has to be true before the member can hand this stage to PRAN. */
export async function readiness(memberId: string, stage: string): Promise<Readiness> {
  const db = read();
  if (stage === "intake") {
    const row = db.intakes.find((i) => i.member_id === memberId);
    const answered = row?.answers.filter((a) => a.value && a.value.trim().length > 0).length ?? 0;
    return answered > 0
      ? { ok: true, reason: "" }
      : { ok: false, reason: "Answer at least one question before sending it to PRAN." };
  }
  if (stage === "documents") {
    const docs = db.documents.filter((d) => d.member_id === memberId);
    const outstanding = docs.filter((d) => d.status === "requested" || d.status === "rejected");
    if (docs.length === 0) {
      return { ok: false, reason: "PRAN has not asked for any documents yet." };
    }
    return outstanding.length === 0
      ? { ok: true, reason: "" }
      : {
          ok: false,
          reason: `${outstanding.length} document${outstanding.length === 1 ? "" : "s"} still outstanding. If you cannot find one, mark it unavailable and it becomes a stated limitation.`,
        };
  }
  if (stage === "footprint") {
    const ledger = db.ledgers.find(
      (l) => l.member_id === memberId && l.status === "published",
    );
    if (!ledger) return { ok: false, reason: "PRAN has not published your footprint yet." };
    const open = ledger.assumptions.filter((a) => a.status === "open");
    return open.length === 0
      ? { ok: true, reason: "" }
      : {
          ok: false,
          reason: `${open.length} assumption${open.length === 1 ? "" : "s"} still to confirm.`,
        };
  }
  return { ok: false, reason: "There is nothing to submit for this step." };
}

export async function submitStage(
  memberId: string,
  stage: "intake" | "documents" | "footprint",
  note: string | null,
): Promise<GateResult> {
  const db = read();
  const submissions = db.submissions.filter((s) => s.member_id === memberId);
  const approvals = db.approvals.filter((a) => a.member_id === memberId);
  const memberStage = currentStage(approvals);
  const ready = await readiness(memberId, stage);

  const gate = canSubmitStage(stage, {
    memberStage,
    submissions,
    ready: ready.ok ? { ok: true } : { ok: false, reason: ready.reason },
  });
  if (!gate.ok) return gate;

  db.submissions.push({
    id: newId("sub"),
    member_id: memberId,
    stage,
    submitted_at: nowIso(),
    note: note && note.trim() ? note.trim() : null,
  });
  const member = db.members.find((m) => m.id === memberId);
  logActivity(db, member?.full_name ?? "Member", member?.member_no ?? null, `${stage} submitted`, "Awaiting approval");
  logTimeline(db, memberId, stage, "Sent to PRAN for approval.");
  write(db);
  return { ok: true, code: "ok" };
}

export async function approveStage(
  memberId: string,
  toStage: "documents" | "footprint" | "certificate",
  staffName: string,
  note: string | null,
): Promise<GateResult> {
  const db = read();
  const submissions = db.submissions.filter((s) => s.member_id === memberId);
  const approvals = db.approvals.filter((a) => a.member_id === memberId);
  const memberStage = currentStage(approvals);

  const gate = canApproveStage(toStage, { memberStage, submissions, approvals });
  if (!gate.ok) return gate;

  db.approvals.push({
    id: newId("apr"),
    member_id: memberId,
    from_stage: memberStage,
    to_stage: toStage,
    approved_by: staffName,
    approved_at: nowIso(),
    note: note && note.trim() ? note.trim() : null,
  });
  const member = db.members.find((m) => m.id === memberId);
  logActivity(db, staffName, member?.member_no ?? null, `Approved: ${memberStage} → ${toStage}`, note ?? "Stage opened");
  logTimeline(db, memberId, "approval", `PRAN approved the previous step. The next step is open.`);
  write(db);
  return { ok: true, code: "ok" };
}

export async function pendingApprovals(): Promise<
  Array<{ member: Member; fromStage: string; toStage: string | null; submittedAt: string; note: string | null }>
> {
  const db = read();
  const rows: Array<{ member: Member; fromStage: string; toStage: string | null; submittedAt: string; note: string | null }> = [];
  for (const member of db.members) {
    const approvals = db.approvals.filter((a) => a.member_id === member.id);
    const stage = currentStage(approvals);
    const to = nextStage(stage);
    if (!to) continue;
    const submission = db.submissions.find((s) => s.member_id === member.id && s.stage === stage);
    if (!submission) continue;
    rows.push({ member, fromStage: stage, toStage: to, submittedAt: submission.submitted_at, note: submission.note });
  }
  return rows.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
}

/* ─────────────────────────── member writes ─────────────────────────── */

export async function saveIntakeAnswer(
  memberId: string,
  code: string,
  value: string,
): Promise<GateResult> {
  const db = read();
  const approvals = db.approvals.filter((a) => a.member_id === memberId);
  const stage = currentStage(approvals);
  if (stage !== "intake") {
    return { ok: false, code: "not_current_stage", reason: "The intake is closed: PRAN has already approved it." };
  }
  const row = db.intakes.find((i) => i.member_id === memberId);
  if (!row) return { ok: false, code: "nothing_submitted", reason: "No intake on file." };
  const answer = row.answers.find((a) => a.question_code === code);
  if (!answer) return { ok: false, code: "nothing_submitted", reason: "Unknown question." };
  answer.value = value;
  answer.answered_at = nowIso();
  write(db);
  return { ok: true, code: "ok" };
}

export async function markDocumentUnavailable(docId: string, memberId: string): Promise<GateResult> {
  const db = read();
  const doc = db.documents.find((d) => d.id === docId && d.member_id === memberId);
  if (!doc) return { ok: false, code: "nothing_submitted", reason: "That document is not yours." };
  doc.status = "not_available";
  doc.note = "Marked unavailable by the member. Becomes a stated limitation.";
  const member = db.members.find((m) => m.id === memberId);
  logActivity(db, member?.full_name ?? "Member", member?.member_no ?? null, "Document marked unavailable", doc.label);
  logTimeline(db, memberId, "documents", `${doc.label}: marked unavailable, to be recorded as a stated limitation.`);
  write(db);
  return { ok: true, code: "ok" };
}

export async function confirmAssumption(
  assumptionId: string,
  memberId: string,
  action: "confirmed" | "corrected",
): Promise<GateResult> {
  const db = read();
  const ledger = db.ledgers.find(
    (l) => l.member_id === memberId && l.status === "published" && l.assumptions.some((a) => a.id === assumptionId),
  );
  if (!ledger) return { ok: false, code: "nothing_submitted", reason: "That assumption is not on your published footprint." };
  const assumption = ledger.assumptions.find((a) => a.id === assumptionId) as Assumption;
  assumption.status = action;
  assumption.confirmed_at = nowIso();
  assumption.confirmed_by = memberId === "m-003" ? "Vikram Sethi" : memberId;
  const member = db.members.find((m) => m.id === memberId);
  logActivity(db, member?.full_name ?? "Member", member?.member_no ?? null, `Assumption ${action}`, assumption.text);
  logTimeline(db, memberId, "ledger", `Assumption ${action}: ${assumption.text}`);
  write(db);
  return { ok: true, code: "ok" };
}

export async function setRecognition(memberId: string, value: "private" | "public"): Promise<GateResult> {
  const db = read();
  const member = db.members.find((m) => m.id === memberId);
  if (!member) return { ok: false, code: "not_signed_in", reason: "No member." };
  member.recognition = value;
  member.recognition_changed_at = nowIso();
  logTimeline(db, memberId, "card", `Recognition choice set to ${value}. Nothing is published before verification.`);
  write(db);
  return { ok: true, code: "ok" };
}

export async function askForRenewal(memberId: string): Promise<GateResult> {
  const db = read();
  const member = db.members.find((m) => m.id === memberId);
  if (!member) return { ok: false, code: "not_signed_in", reason: "No member." };
  logActivity(db, member.full_name, member.member_no, "Asked about renewal", "Recorded. The contact replies by hand.");
  logTimeline(db, memberId, "renewal", "You asked your contact about next year. The choice is recorded; nothing is renewed automatically.");
  write(db);
  return { ok: true, code: "ok" };
}

/* ─────────────────────────── admin writes ─────────────────────────── */

export async function recordPayment(input: {
  memberId: string;
  amount: number;
  receivedOn: string;
  reference: string;
  method: Payment["method"];
  reserve: number;
  fee: number;
  staffName: string;
}): Promise<GateResult> {
  if (!input.reference.trim()) {
    return { ok: false, code: "nothing_submitted", reason: "The bank reference is the record. It cannot be empty." };
  }
  if (input.amount <= 0) {
    return { ok: false, code: "nothing_submitted", reason: "An amount is required." };
  }
  if (input.reserve + input.fee !== input.amount) {
    return {
      ok: false,
      code: "nothing_submitted",
      reason: "The reserve and the fee have to add up to the amount received.",
    };
  }
  const db = read();
  const member = db.members.find((m) => m.id === input.memberId);
  if (!member) return { ok: false, code: "nothing_submitted", reason: "No such member." };
  db.payments.push({
    id: newId("pay"),
    member_id: input.memberId,
    kind: "joining",
    amount_inr: input.amount,
    received_on: input.receivedOn,
    reference: input.reference.trim(),
    method: input.method,
    reserve_portion: input.reserve,
    fee_portion: input.fee,
    recorded_by: input.staffName,
    reverses_payment_id: null,
    note: null,
  });
  logActivity(db, input.staffName, member.member_no, "Payment recorded", `${input.reference.trim()}`);
  logTimeline(db, member.id, "payment", "Payment recorded by hand against the bank statement.");
  write(db);
  return { ok: true, code: "ok" };
}

export interface CreateMemberInput {
  requestId: string | null;
  fullName: string;
  email: string;
  phone: string;
  city: string | null;
  plan: "one" | "two";
  staffName: string;
  /** The money, recorded in the same action. A member cannot exist without it. */
  payment: { amount: number; receivedOn: string; reference: string; method: Payment["method"]; reserve: number; fee: number };
}

export async function createMember(
  input: CreateMemberInput,
): Promise<{ ok: true; member: Member } | { ok: false; reason: string }> {
  if (!input.fullName.trim() || !input.email.trim()) {
    return { ok: false, reason: "A name and an email are required." };
  }
  if (!input.payment.reference.trim()) {
    return { ok: false, reason: "The bank reference is the record. It cannot be empty." };
  }
  if (input.payment.amount <= 0) {
    return { ok: false, reason: "An amount is required." };
  }
  if (input.payment.reserve + input.payment.fee !== input.payment.amount) {
    return { ok: false, reason: "The reserve and the fee have to add up to the amount received." };
  }
  const db = read();
  if (db.members.some((m) => m.email.toLowerCase() === input.email.trim().toLowerCase())) {
    return { ok: false, reason: "That email already has a member account." };
  }

  const nextNo = db.members.reduce((max, m) => Math.max(max, m.member_no), 0) + 1;
  const member: Member = {
    id: newId("m"),
    member_no: nextNo,
    full_name: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    city: input.city?.trim() || null,
    plan_code: input.plan,
    joined_on: nowIso().slice(0, 10),
    fy_pool: seed.FY,
    manager_id: "staff-nitin",
    backup_manager_id: null,
    recognition: "private",
    recognition_changed_at: nowIso(),
    card_state: "not_ordered",
    status: "open",
  };
  db.members.push(member);

  db.payments.push({
    id: newId("pay"),
    member_id: member.id,
    kind: "joining",
    amount_inr: input.payment.amount,
    received_on: input.payment.receivedOn,
    reference: input.payment.reference.trim(),
    method: input.payment.method,
    reserve_portion: input.payment.reserve,
    fee_portion: input.payment.fee,
    recorded_by: input.staffName,
    reverses_payment_id: null,
    note: null,
  });

  db.intakes.push({
    id: `intake-${member.id}`,
    member_id: member.id,
    fy: seed.FY,
    status: "draft",
    started_at: nowIso(),
    submitted_at: null,
    version: 1,
    answers: [],
  });

  if (input.requestId) {
    const req = db.requests.find((r) => r.id === input.requestId);
    if (req) {
      req.decision = "accepted";
      req.decided_by = input.staffName;
      req.decided_at = nowIso();
    }
  }

  const no = String(member.member_no).padStart(3, "0");
  logActivity(db, input.staffName, member.member_no, "Member created", `Number ${no} issued after payment`);
  logTimeline(db, member.id, "member", `Membership opened. Number ${no} issued.`);
  write(db);
  return { ok: true, member };
}

export async function decideRequest(
  requestId: string,
  decision: "accepted" | "declined",
  staffName: string,
): Promise<GateResult> {
  const db = read();
  const req = db.requests.find((r) => r.id === requestId);
  if (!req) return { ok: false, code: "nothing_submitted", reason: "No such request." };
  req.decision = decision;
  req.decided_by = staffName;
  req.decided_at = nowIso();
  logActivity(db, staffName, null, `Request ${decision}`, req.name);
  write(db);
  return { ok: true, code: "ok" };
}
