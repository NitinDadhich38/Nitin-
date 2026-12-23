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

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { INTAKE_QUESTIONS as PRE_INTERVIEW_QUESTIONS } from "./intake-questions";
import { hydrate, ledgerReviewErrors } from "./ledger";
import { sortRequestsReferralFirst } from "./requests";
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
  MessageLogEntry,
  Payment,
  PoolNote,
  PublicRequestStatus,
  StageApproval,
  StageSubmission,
  Staff,
  TimelineEvent,
} from "./types";
import { isCompleteTwelveMonthPeriod, methodFactor, METHOD_UNCERTAINTY_PCT } from "./method-factors";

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
  messages: MessageLogEntry[];
  themes: Record<string, "removals" | "community" | "balanced">;
}

const DATA_DIR = path.join(process.cwd(), ".local-membership", process.env.NODE_ENV === "development" && process.env.PRAN_REVIEW === "1" ? "review" : ".");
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
    messages: [],
    themes: { "m-001": "removals", "m-002": "balanced", "m-003": "balanced" },
  };
}

function read(): Db {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Db;
    if (!Array.isArray(parsed.messages)) parsed.messages = [];
    for (const r of parsed.requests ?? []) {
      if (!r.status_token) r.status_token = crypto.randomUUID();
    }
    return parsed;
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
    .filter((l) => l.member_id === memberId && ["with_member", "published", "superseded"].includes(l.status))
    .sort((a, b) => b.version - a.version);
  return published[0] ? hydrate(published[0]) : null;
}

export async function adminLedgerFor(memberId: string): Promise<Ledger | null> {
  const rows = read().ledgers.filter((row) => row.member_id === memberId).sort((a, b) => b.version - a.version);
  return rows[0] ? hydrate(rows[0]) : null;
}

export async function ledgerById(id: string): Promise<Ledger | null> {
  const l = read().ledgers.find((x) => x.id === id);
  return l ? hydrate(l) : null;
}

export async function saveLedgerCalculation(input: {
  ledgerId: string;
  enteredBy: string;
  staffId?: string;
  periodStart: string;
  periodEnd: string;
  lines: Array<{ label: string; category: string; activity: number; unit: string; factorKey: string; dataClass: "A" | "B" | "C" | "D"; source: string; excluded?: boolean; reperformed?: boolean }>;
}): Promise<Ledger> {
  const db = read();
  const ledger = db.ledgers.find((row) => row.id === input.ledgerId);
  if (!ledger) throw new Error("Ledger not found.");
  if (["with_member", "published", "superseded"].includes(ledger.status)) throw new Error("A ledger sent to a member or already published is immutable. Create a new version to correct it.");
  if (!input.lines.length || input.lines.length > 100) throw new Error("Add between 1 and 100 calculation lines.");
  if (!isCompleteTwelveMonthPeriod(input.periodStart, input.periodEnd)) throw new Error("Choose one continuous period of twelve complete calendar months.");
  ledger.period_start = input.periodStart;
  ledger.period_end = input.periodEnd;
  const now = new Date().toISOString();
  ledger.method_version = "PRAN Personal Footprint Method v1.1 (internal implementation)";
  ledger.factor_set = "PRAN Method v1 factor transcription (draft, not independently reviewed)";
  ledger.lines = input.lines.map((row, index) => {
    const factor = methodFactor(row.factorKey);
    if (!factor) throw new Error(`Unknown factor on line ${index + 1}.`);
    if (!["A", "B", "C", "D"].some((value) => value === row.dataClass)) throw new Error(`Choose a valid evidence class on line ${index + 1}.`);
    if (!Number.isFinite(row.activity) || row.activity < 0 || row.activity > 1e12) throw new Error(`Activity must be a finite non-negative value on line ${index + 1}.`);
    const factorActivityUnit = factor.unit.split("/")[1];
    if (!row.label.trim() || !row.category.trim() || !row.unit.trim() || row.unit !== factorActivityUnit || !row.source.trim() || row.source.length > 500) throw new Error(`Complete the label, matching activity unit, and evidence/source on line ${index + 1}.`);
    const directTonnes = factor.unit.startsWith("tCO2e/");
    const tco2e = row.activity * factor.value / (directTonnes ? 1 : 1000);
    if (!Number.isFinite(tco2e)) throw new Error(`Calculation overflow on line ${index + 1}.`);
    return {
      id: crypto.randomUUID(), ledger_id: ledger.id, category: row.category.trim(), label: row.label.trim(),
      activity_value: row.activity, activity_unit: row.unit, factor_key: factor.key, tco2e: Math.round(tco2e * 1000) / 1000,
      data_class: row.dataClass, source_kind: "manual" as const, source_ref: row.source.trim(), source_label: row.source.trim(),
      entered_by: input.enteredBy, entered_on: now.slice(0, 10), uncertainty_pct: METHOD_UNCERTAINTY_PCT[row.dataClass], is_excluded: Boolean(row.excluded),
      reperformed: Boolean(row.reperformed),
    };
  });
  ledger.checked_by = "Not independently checked";
  const result = hydrate(ledger);
  const index = db.ledgers.findIndex((row) => row.id === ledger.id);
  db.ledgers[index] = result;
  write(db);
  return result;
}

export async function createLedgerDraft(input: { memberId: string; staffId: string; staffName: string }): Promise<Ledger> {
  const db = read();
  const member = db.members.find((row) => row.id === input.memberId);
  if (!member) throw new Error("Member not found.");
  const previous = db.ledgers.filter((row) => row.member_id === member.id && row.fy === member.fy_pool);
  const ledger: Ledger = {
    id: crypto.randomUUID(), member_id: member.id, fy: member.fy_pool,
    version: Math.max(0, ...previous.map((row) => row.version)) + 1,
    period_start: null, period_end: null,
    status: "draft", method_version: "PRAN Personal Footprint Method v1.1 (internal implementation)",
    factor_set: "PRAN Method v1 factor transcription (draft, not independently reviewed)",
    total_tco2e: 0, margin_tco2e: 0, credit_need_tco2e: 0, published_at: null, published_by: null,
    prepared_by: input.staffName, checked_by: "Not independently checked", content_hash: "",
    limitations: ["Method v1 is a draft; factors and class tolerances are not independently reviewed."],
    lines: [], assumptions: [], exclusions: [],
  };
  db.ledgers.push(ledger); write(db); return ledger;
}

export async function reviewLedgerDraft(input: { ledgerId: string; reviewerId: string; reviewerName: string }): Promise<void> {
  const db = read();
  const ledger = db.ledgers.find((row) => row.id === input.ledgerId);
  if (!ledger || !["draft", "in_review"].includes(ledger.status)) throw new Error("Only an unpublished draft can be reviewed.");
  const errors = ledgerReviewErrors(ledger, input.reviewerName);
  if (errors.length) throw new Error(errors.join(" "));
  ledger.checked_by = input.reviewerName;
  ledger.status = "in_review";
  write(db);
}

export async function publishLedger(input: { ledgerId: string; staffId: string; staffName: string }): Promise<void> {
  const db = read();
  const ledger = db.ledgers.find((row) => row.id === input.ledgerId);
  if (!ledger || !["draft", "in_review"].includes(ledger.status)) throw new Error("Only a reviewed draft can be published.");
  const errors = ledgerReviewErrors(ledger);
  if (errors.length) throw new Error(errors.join(" "));
  if (ledger.status !== "in_review" || !ledger.checked_by || ledger.checked_by !== input.staffName) throw new Error("Record your owner sign-off first.");
  ledger.status = "with_member";
  logTimeline(db, ledger.member_id, "ledger", `Footprint estimate ready for member review, version ${ledger.version}: ${ledger.total_tco2e.toFixed(3)} tonnes.`, true);
  write(db);
}

export async function allLedgers(): Promise<Ledger[]> {
  return read().ledgers.map(hydrate);
}

export async function requests(): Promise<MemberRequest[]> {
  return sortRequestsReferralFirst(read().requests);
}

export async function requestById(id: string): Promise<MemberRequest | null> {
  return read().requests.find((r) => r.id === id) ?? null;
}

export async function requestByToken(token: string): Promise<PublicRequestStatus | null> {
  const cleanToken = token.trim();
  if (!cleanToken) return null;
  const db = read();
  const req = db.requests.find((r) => r.status_token === cleanToken);
  if (!req) return null;
  const memberOpened = db.members.some((m) => m.email.toLowerCase() === req.email.toLowerCase());
  return {
    id: req.id,
    name: req.name,
    plan_interest: req.plan_interest,
    contact_pref: req.contact_pref,
    has_referral: Boolean(req.invited_by && req.invited_by.trim()),
    decision: req.decision,
    decided_at: req.decided_at,
    created_at: req.created_at,
    member_opened: memberOpened,
  };
}

export async function messagesForRequest(requestId: string): Promise<MessageLogEntry[]> {
  return read()
    .messages.filter((m) => m.request_id === requestId)
    .sort((a, b) => b.sent_at.localeCompare(a.sent_at));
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
      (l) => l.member_id === memberId && ["with_member", "published"].includes(l.status),
    );
    if (!ledger) return { ok: false, reason: "PRAN has not sent your estimate for review yet." };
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
  if (stage === "intake") {
    const intakeRow = db.intakes.find((i) => i.member_id === memberId);
    if (intakeRow) {
      intakeRow.status = "submitted";
      intakeRow.submitted_at = nowIso();
    }
  }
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
  staffId: string,
  note: string | null,
): Promise<GateResult> {
  const db = read();
  const submissions = db.submissions.filter((s) => s.member_id === memberId);
  const approvals = db.approvals.filter((a) => a.member_id === memberId);
  const memberStage = currentStage(approvals);

  const gate = canApproveStage(toStage, { memberStage, submissions, approvals });
  if (!gate.ok) return gate;
  const readyLedger = toStage === "certificate"
    ? db.ledgers.filter((row) => row.member_id === memberId && row.status === "with_member").sort((a, b) => b.version - a.version)[0]
    : undefined;
  if (toStage === "certificate" && !readyLedger) return { ok: false, code: "nothing_submitted", reason: "Send a calculated estimate for member review before completing this step." };

  db.approvals.push({
    id: newId("apr"),
    member_id: memberId,
    from_stage: memberStage,
    to_stage: toStage,
    approved_by: staffName,
    approved_at: nowIso(),
    note: note && note.trim() ? note.trim() : null,
  });
  if (toStage === "certificate" && readyLedger) {
    readyLedger.status = "published";
    readyLedger.published_at = nowIso();
    readyLedger.published_by = staffName;
  }
  const member = db.members.find((m) => m.id === memberId);
  logActivity(db, staffName, member?.member_no ?? null, `Approved: ${memberStage} → ${toStage}`, note ?? "Stage opened");
  logTimeline(db, memberId, "approval", `PRAN approved the previous step. The next step is open.`);
  void staffId;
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

export async function documentReceived(docId: string, memberId: string, storagePath: string): Promise<GateResult> {
  const db = read();
  const doc = db.documents.find((row) => row.id === docId && row.member_id === memberId);
  if (!doc || !["requested", "rejected"].includes(doc.status)) return { ok: false, code: "nothing_submitted", reason: "That document is not open for upload." };
  doc.status = "received";
  doc.storage_path = storagePath;
  doc.uploaded_at = nowIso();
  doc.note = null;
  write(db);
  return { ok: true, code: "ok" };
}

export async function updateDocumentReview(input: { docId: string; status: "verified" | "rejected"; staffId: string; staffName: string; note?: string }): Promise<GateResult> {
  const db = read();
  const doc = db.documents.find((row) => row.id === input.docId);
  if (!doc || doc.status !== "received" || !doc.storage_path) return { ok: false, code: "nothing_submitted", reason: "Only a received private file can be reviewed." };
  if (input.status === "rejected" && !input.note?.trim()) return { ok: false, code: "nothing_submitted", reason: "Tell the member what needs correcting." };
  doc.status = input.status;
  doc.verified_at = nowIso();
  doc.verified_by = input.staffName;
  doc.note = input.status === "rejected" ? input.note!.trim().slice(0, 500) : null;
  write(db);
  return { ok: true, code: "ok" };
}

export async function scheduleInterview(input: { memberId: string; scheduledAt: string; duration: number; mode: string; details: string; staffId: string; staffName: string }): Promise<void> {
  const db = read();
  const member = db.members.find((row) => row.id === input.memberId);
  if (!member) throw new Error("Member not found.");
  const at = new Date(input.scheduledAt);
  if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) throw new Error("Choose an interview time in the future.");
  if (![50, 60].includes(input.duration) || !["video", "phone", "in-person"].includes(input.mode)) throw new Error("Choose a valid duration and interview format.");
  if (!input.details.trim()) throw new Error("Add the meeting link, phone instructions or venue.");
  const details = input.details.trim().slice(0, 500);
  const message = `Lifestyle interview scheduled for ${at.toISOString()} (${input.duration} minutes, ${input.mode}). ${details}`;
  db.messages.push({ id: newId("msg"), member_id: member.id, request_id: null, channel: "email", subject: "Your PRAN lifestyle interview", body: message, sent_at: nowIso(), sent_by: input.staffName });
  logTimeline(db, member.id, "interview", `Lifestyle interview scheduled for ${at.toISOString()} (${input.duration} minutes, ${input.mode}).`, true);
  write(db);
}

export async function confirmAssumption(
  assumptionId: string,
  memberId: string,
  action: "confirmed" | "corrected",
): Promise<GateResult> {
  const db = read();
  const ledger = db.ledgers.find(
    (l) => l.member_id === memberId && l.status === "with_member" && l.assumptions.some((a) => a.id === assumptionId),
  );
  if (!ledger) return { ok: false, code: "nothing_submitted", reason: "That assumption is not on the estimate PRAN sent for your review." };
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
  staffId: string;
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
  if (Math.round(input.reserve*100) + Math.round(input.fee*100) !== Math.round(input.amount*100)) {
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
  staffId: string;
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
  if (!input.requestId) return { ok: false, reason: "A membership request must be accepted before opening an account." };
  const acceptedRequest = db.requests.find((r) => r.id === input.requestId);
  if (!acceptedRequest || acceptedRequest.decision !== "accepted") return { ok: false, reason: "Only an accepted membership request can be opened." };
  if (acceptedRequest.email.toLowerCase() !== input.email.trim().toLowerCase()) return { ok: false, reason: "The member email must match the accepted request." };
  if (db.staff.some((s) => s.email.toLowerCase() === input.email.trim().toLowerCase() && s.active)) {
    return { ok: false, reason: "That email belongs to a PRAN staff account. Staff and member accounts must stay separate." };
  }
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
    answers: PRE_INTERVIEW_QUESTIONS.map((q) => ({
      question_code: q.code,
      section: q.section,
      prompt: q.prompt,
      value: null,
      data_class: q.cls,
      answered_at: null,
    })),
  });

  const no = String(member.member_no).padStart(3, "0");
  logActivity(db, input.staffName, member.member_no, "Member created", `Number ${no} issued after payment`);
  logTimeline(db, member.id, "member", `Membership opened. Number ${no} issued.`);
  write(db);
  return { ok: true, member };
}

export async function createRequest(input: {
  name: string;
  email: string;
  phone: string;
  city: string | null;
  plan_interest: MemberRequest["plan_interest"];
  contact_pref: MemberRequest["contact_pref"];
  invited_by: string | null;
  note: string | null;
  mail_state: "sent" | "failed";
}): Promise<MemberRequest> {
  const db = read();
  const createdAt = nowIso();
  const req: MemberRequest = {
    id: newId("req"),
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    city: input.city?.trim() || null,
    plan_interest: input.plan_interest,
    contact_pref: input.contact_pref,
    invited_by: input.invited_by?.trim() || null,
    note: input.note?.trim() || null,
    consent_at: createdAt,
    mail_state: input.mail_state,
    decision: "pending",
    decided_by: null,
    decided_at: null,
    decision_note: null,
    status_token: crypto.randomUUID(),
    created_at: createdAt,
  };
  db.requests.push(req);
  const referralDetail = req.invited_by ? `Referred by ${req.invited_by}` : "No referral listed";
  logActivity(db, req.name, null, "Request received", referralDetail);
  write(db);
  return req;
}

export async function updateRequestMailState(requestId: string, mailState: "sent" | "failed"): Promise<void> {
  const db = read();
  const req = db.requests.find((r) => r.id === requestId);
  if (!req) return;
  req.mail_state = mailState;
  write(db);
}

export async function decideRequest(
  requestId: string,
  decision: "accepted" | "declined",
  staffName: string,
  staffId: string,
  note?: string | null,
): Promise<GateResult> {
  const db = read();
  const req = db.requests.find((r) => r.id === requestId);
  if (!req) return { ok: false, code: "nothing_submitted", reason: "No such request." };
  if (req.decision !== "pending") return { ok: false, code: "nothing_submitted", reason: "Already decided." };
  req.decision = decision;
  req.decided_by = staffName;
  req.decided_at = nowIso();
  req.decision_note = note?.trim() || null;
  logActivity(db, staffName, null, `Request ${decision}`, req.name);
  write(db);
  return { ok: true, code: "ok" };
}

export async function logMessage(input: {
  requestId?: string | null;
  memberId?: string | null;
  channel: "whatsapp" | "email" | "call";
  subject?: string | null;
  body: string;
  staffName: string;
}): Promise<MessageLogEntry> {
  const db = read();
  const entry: MessageLogEntry = {
    id: newId("msg"),
    member_id: input.memberId ?? null,
    request_id: input.requestId ?? null,
    channel: input.channel,
    subject: input.subject ?? null,
    body: input.body,
    sent_at: nowIso(),
    sent_by: input.staffName,
  };
  db.messages.push(entry);
  const target =
    input.requestId
      ? db.requests.find((r) => r.id === input.requestId)?.name ?? "Requester"
      : db.members.find((m) => m.id === input.memberId)?.full_name ?? "Member";
  logActivity(db, input.staffName, null, `Coordinated via ${input.channel}`, target);
  write(db);
  return entry;
}
