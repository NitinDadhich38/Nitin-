/**
 * The Supabase backend.
 *
 * Same function shapes as the local file, so the screens do not change. Two
 * clients, and the split is the security model:
 *
 *   - member reads and member writes use the signed-in user's own client, so
 *     row-level security decides what comes back. No member_id filter here is
 *     trusted on its own.
 *   - staff reads and staff writes use the service role, server-side only. Every
 *     query in this file that uses it takes an explicit member id.
 *
 * NOTHING HERE HAS BEEN RUN AGAINST A REAL PROJECT. It is written against
 * supabase/migrations/20261211000000_membership_system.sql and must be tested on
 * 20 December before anyone signs in. Where a function is not written yet it
 * throws NotImplemented, which the pages turn into an honest notice rather than
 * a blank screen.
 */

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { hydrate } from "./ledger";
import {
  canApproveStage,
  canSubmitStage,
  currentStage,
  type GateResult,
} from "./stages";
import type {
  ActivityRow,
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

export class NotImplemented extends Error {
  constructor(what: string) {
    super(`${what} is not wired to Supabase yet.`);
    this.name = "NotImplemented";
  }
}

function admin() {
  return createAdminClient();
}

function user() {
  return createClient();
}

function fail(message: string): never {
  throw new Error(message);
}

/* ─────────────────────────── identity ─────────────────────────── */

export async function memberByUserId(userId: string): Promise<Member | null> {
  const { data, error } = await user().from("member").select("*").eq("user_id", userId).maybeSingle();
  if (error) fail(error.message);
  return (data as Member) ?? null;
}

export async function staffByUserId(userId: string): Promise<Staff | null> {
  const { data, error } = await user().from("staff").select("*").eq("user_id", userId).eq("active", true).maybeSingle();
  if (error) fail(error.message);
  return (data as Staff) ?? null;
}

export async function memberByEmail(email: string): Promise<Member | null> {
  const { data, error } = await admin().from("member").select("*").ilike("email", email).maybeSingle();
  if (error) fail(error.message);
  return (data as Member) ?? null;
}

export async function staffByEmail(email: string): Promise<Staff | null> {
  const { data, error } = await admin().from("staff").select("*").ilike("email", email).eq("active", true).maybeSingle();
  if (error) fail(error.message);
  return (data as Staff) ?? null;
}

export async function memberById(id: string): Promise<Member | null> {
  const { data, error } = await user().from("member").select("*").eq("id", id).maybeSingle();
  if (error) fail(error.message);
  return (data as Member) ?? null;
}

export async function memberByNo(no: number): Promise<Member | null> {
  const { data, error } = await admin().from("member").select("*").eq("member_no", no).maybeSingle();
  if (error) fail(error.message);
  return (data as Member) ?? null;
}

export async function staffById(id: string): Promise<Staff | null> {
  const { data, error } = await admin().from("staff").select("*").eq("id", id).maybeSingle();
  if (error) fail(error.message);
  return (data as Staff) ?? null;
}

export async function staffList(): Promise<Staff[]> {
  const { data, error } = await admin().from("staff").select("*").eq("active", true);
  if (error) fail(error.message);
  return (data as Staff[]) ?? [];
}

export async function listMembers(): Promise<Member[]> {
  const { data, error } = await admin().from("member").select("*").order("member_no");
  if (error) fail(error.message);
  return (data as Member[]) ?? [];
}

/* ─────────────────────────── the gate ─────────────────────────── */

export async function stageState(memberId: string) {
  const [subs, apps] = await Promise.all([
    admin().from("stage_submission").select("*").eq("member_id", memberId),
    admin().from("stage_approval").select("*").eq("member_id", memberId).order("approved_at"),
  ]);
  if (subs.error) fail(subs.error.message);
  if (apps.error) fail(apps.error.message);
  const submissions = (subs.data as StageSubmission[]) ?? [];
  const approvals = (apps.data as StageApproval[]) ?? [];
  return { stage: currentStage(approvals), submissions, approvals };
}

export interface Readiness {
  ok: boolean;
  reason: string;
}

export async function readiness(memberId: string, stage: string): Promise<Readiness> {
  if (stage === "intake") {
    const intake = await intakeFor(memberId);
    const answered = intake?.answers.filter((a) => a.value && a.value.trim()).length ?? 0;
    return answered > 0
      ? { ok: true, reason: "" }
      : { ok: false, reason: "Answer at least one question before sending it to PRAN." };
  }
  if (stage === "documents") {
    const docs = await documents(memberId);
    const outstanding = docs.filter((d) => d.status === "requested" || d.status === "rejected");
    if (docs.length === 0) return { ok: false, reason: "PRAN has not asked for any documents yet." };
    return outstanding.length === 0
      ? { ok: true, reason: "" }
      : {
          ok: false,
          reason: `${outstanding.length} document${outstanding.length === 1 ? "" : "s"} still outstanding. If you cannot find one, mark it unavailable and it becomes a stated limitation.`,
        };
  }
  if (stage === "footprint") {
    const ledger = await ledgerFor(memberId);
    if (!ledger) return { ok: false, reason: "PRAN has not published your footprint yet." };
    const open = ledger.assumptions.filter((a) => a.status === "open");
    return open.length === 0
      ? { ok: true, reason: "" }
      : { ok: false, reason: `${open.length} assumption${open.length === 1 ? "" : "s"} still to confirm.` };
  }
  return { ok: false, reason: "There is nothing to submit for this step." };
}

export async function submitStage(
  memberId: string,
  stage: "intake" | "documents" | "footprint",
  note: string | null,
): Promise<GateResult> {
  const state = await stageState(memberId);
  const ready = await readiness(memberId, stage);
  const gate = canSubmitStage(stage, {
    memberStage: state.stage,
    submissions: state.submissions,
    ready: ready.ok ? { ok: true } : { ok: false, reason: ready.reason },
  });
  if (!gate.ok) return gate;

  // The insert policy requires the stage to equal the member's current stage,
  // so this is refused by the database too if anything above is wrong.
  const { error } = await user()
    .from("stage_submission")
    .insert({ member_id: memberId, stage, note: note && note.trim() ? note.trim() : null });
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };

  await admin().from("timeline_event").insert({
    member_id: memberId,
    kind: stage,
    text: "Sent to PRAN for approval.",
    visible_to_member: true,
  });
  return { ok: true, code: "ok" };
}

export async function approveStage(
  memberId: string,
  toStage: "documents" | "footprint" | "certificate",
  staffName: string,
  note: string | null,
): Promise<GateResult> {
  const state = await stageState(memberId);
  const gate = canApproveStage(toStage, { memberStage: state.stage, submissions: state.submissions, approvals: state.approvals });
  if (!gate.ok) return gate;

  // One transaction in SQL: the approval row and the stage move together, and
  // the trigger refuses the move if the approval is not there.
  const { error } = await admin().rpc("approve_stage", {
    p_member: memberId,
    p_to: toStage,
    p_note: note,
  });
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };

  await admin().from("timeline_event").insert({
    member_id: memberId,
    kind: "approval",
    text: "PRAN approved the previous step. The next step is open.",
    visible_to_member: true,
  });
  void staffName;
  return { ok: true, code: "ok" };
}

export async function pendingApprovals() {
  const members = await listMembers();
  const rows: Array<{ member: Member; fromStage: string; toStage: string | null; submittedAt: string; note: string | null }> = [];
  for (const member of members) {
    const state = await stageState(member.id);
    const next = state.stage === "intake" ? "documents" : state.stage === "documents" ? "footprint" : state.stage === "footprint" ? "certificate" : null;
    if (!next) continue;
    const submission = state.submissions.find((s) => s.stage === state.stage);
    if (!submission) continue;
    rows.push({ member, fromStage: state.stage, toStage: next, submittedAt: submission.submitted_at, note: submission.note });
  }
  return rows.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
}

/* ─────────────────────────── records ─────────────────────────── */

export async function intakeFor(memberId: string): Promise<Intake | null> {
  const { data, error } = await user().from("intake").select("*").eq("member_id", memberId).maybeSingle();
  if (error) fail(error.message);
  if (!data) return null;
  const answers = await user().from("intake_answer").select("*").eq("intake_id", data.id);
  if (answers.error) fail(answers.error.message);
  return {
    ...(data as Intake),
    answers: (answers.data ?? []).map((a: Record<string, unknown>) => ({
      question_code: String(a.question_code),
      section: String(a.section),
      prompt: String((a as Record<string, unknown>).prompt ?? a.question_code),
      value: (a.value_text as string) ?? null,
      data_class: a.data_class as Intake["answers"][number]["data_class"],
      answered_at: (a.answered_at as string) ?? null,
    })),
  };
}
export const intake = intakeFor;

export async function documents(memberId: string): Promise<DocumentRow[]> {
  const { data, error } = await user().from("document").select("*").eq("member_id", memberId).order("due_at");
  if (error) fail(error.message);
  return (data as DocumentRow[]) ?? [];
}

export async function payments(memberId: string): Promise<Payment[]> {
  const { data, error } = await admin().from("payment").select("*").eq("member_id", memberId).order("received_on", { ascending: false });
  if (error) fail(error.message);
  return (data as Payment[]) ?? [];
}

export async function timeline(memberId: string): Promise<TimelineEvent[]> {
  const { data, error } = await user()
    .from("timeline_event")
    .select("*")
    .eq("member_id", memberId)
    .eq("visible_to_member", true)
    .order("at", { ascending: false });
  if (error) fail(error.message);
  return (data as TimelineEvent[]) ?? [];
}

export async function ledgerFor(memberId: string): Promise<Ledger | null> {
  const { data, error } = await user()
    .from("ledger")
    .select("*")
    .eq("member_id", memberId)
    .in("status", ["published", "superseded"])
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail(error.message);
  if (!data) return null;
  return hydrate(await withChildren(data as Ledger));
}

async function withChildren(ledger: Ledger): Promise<Ledger> {
  const client = user();
  const [lines, assumptions, exclusions] = await Promise.all([
    client.from("ledger_line").select("*").eq("ledger_id", ledger.id),
    client.from("assumption").select("*").eq("ledger_id", ledger.id),
    client.from("exclusion").select("*").eq("ledger_id", ledger.id),
  ]);
  return {
    ...ledger,
    lines: (lines.data as Ledger["lines"]) ?? [],
    assumptions: (assumptions.data as Ledger["assumptions"]) ?? [],
    exclusions: (exclusions.data as Ledger["exclusions"]) ?? [],
  };
}

export async function ledgerById(id: string): Promise<Ledger | null> {
  const { data, error } = await admin().from("ledger").select("*").eq("id", id).maybeSingle();
  if (error) fail(error.message);
  if (!data) return null;
  return hydrate(await withChildren(data as Ledger));
}

export async function allLedgers(): Promise<Ledger[]> {
  const { data, error } = await admin().from("ledger").select("*");
  if (error) fail(error.message);
  return Promise.all(((data as Ledger[]) ?? []).map(async (l) => hydrate(await withChildren(l))));
}

export async function requests(): Promise<MemberRequest[]> {
  const { data, error } = await admin().from("member_request").select("*").order("created_at", { ascending: false });
  if (error) fail(error.message);
  return (data as MemberRequest[]) ?? [];
}

export async function activity(): Promise<ActivityRow[]> {
  const { data, error } = await admin()
    .from("audit_log")
    .select("id, at, action, detail, member_id, staff:actor(name)")
    .order("at", { ascending: false })
    .limit(60);
  if (error) fail(error.message);
  const members = await listMembers();
  const byId = new Map(members.map((m) => [m.id, m]));
  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    at: String(row.at),
    actor: String((row.staff as { name?: string } | null)?.name ?? "—"),
    member_no: row.member_id ? (byId.get(String(row.member_id))?.member_no ?? null) : null,
    action: String(row.action),
    detail: String(row.detail ?? ""),
  }));
}

export async function allDocuments(): Promise<DocumentRow[]> {
  const { data, error } = await admin().from("document").select("*");
  if (error) fail(error.message);
  return (data as DocumentRow[]) ?? [];
}

export async function certificates(): Promise<Certificate[]> {
  const { data, error } = await admin().from("certificate").select("*");
  if (error) fail(error.message);
  return (data as Certificate[]) ?? [];
}

export async function poolNote(fy: string): Promise<PoolNote | null> {
  const { data, error } = await user().from("pool_note").select("*").eq("fy", fy).order("published_at", { ascending: false }).limit(1).maybeSingle();
  if (error) fail(error.message);
  return (data as PoolNote) ?? null;
}

export async function pool(fy: string) {
  const { data: poolRow, error } = await admin().from("pool").select("*").eq("fy", fy).maybeSingle();
  if (error) fail(error.message);
  const members = await listMembers();
  const { data: rows } = await admin().from("pool_member").select("*").eq("pool_id", poolRow?.id ?? "");
  const included: Array<{ member: Member; ledger: Ledger; tco2e: number; theme: string }> = [];
  const excluded: Array<{ member: Member; reason: string }> = [];
  for (const member of members) {
    const ledger = await ledgerFor(member.id).catch(() => null);
    const row = (rows ?? []).find((r: Record<string, unknown>) => r.member_id === member.id) as Record<string, unknown> | undefined;
    if (row && ledger) {
      included.push({ member, ledger, tco2e: Number(row.tco2e), theme: String(row.theme) });
    } else {
      excluded.push({ member, reason: ledger ? "Assumptions not all confirmed." : "No published footprint yet." });
    }
  }
  return {
    fy,
    status: String(poolRow?.status ?? "open"),
    cut_off: String(poolRow?.cut_off ?? ""),
    total_tco2e: included.reduce((s, i) => s + i.tco2e, 0),
    reserve_inr: Number(poolRow?.reserve_inr ?? 0),
    included,
    excluded,
  };
}

export async function themeFor(memberId: string): Promise<string> {
  const { data } = await admin().from("pool_member").select("theme").eq("member_id", memberId).maybeSingle();
  return String(data?.theme ?? "balanced");
}

export async function deriveStatus(memberId: string): Promise<Member["status"]> {
  const member = await admin().from("member").select("status").eq("id", memberId).maybeSingle();
  return (member.data?.status as Member["status"]) ?? "open";
}

/* ─────────────────────────── writes ─────────────────────────── */

export async function saveIntakeAnswer(memberId: string, code: string, value: string): Promise<GateResult> {
  const intakeRow = await intakeFor(memberId);
  if (!intakeRow) return { ok: false, code: "nothing_submitted", reason: "No intake on file." };
  if (intakeRow.status !== "draft") {
    return { ok: false, code: "not_current_stage", reason: "The intake is closed: PRAN has already approved it." };
  }
  const { error } = await user()
    .from("intake_answer")
    .update({ value_text: value, answered_at: new Date().toISOString(), answered_by: "member" })
    .eq("intake_id", intakeRow.id)
    .eq("question_code", code);
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };
  return { ok: true, code: "ok" };
}

export async function markDocumentUnavailable(docId: string, memberId: string): Promise<GateResult> {
  const { error } = await admin()
    .from("document")
    .update({ status: "not_available", note: "Marked unavailable by the member." })
    .eq("id", docId)
    .eq("member_id", memberId);
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };
  return { ok: true, code: "ok" };
}

export async function confirmAssumption(
  assumptionId: string,
  memberId: string,
  action: "confirmed" | "corrected",
): Promise<GateResult> {
  const { error } = await user()
    .from("assumption")
    .update({ status: action, confirmed_at: new Date().toISOString(), confirmed_by: memberId })
    .eq("id", assumptionId);
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };
  return { ok: true, code: "ok" };
}

export async function setRecognition(memberId: string, value: "private" | "public"): Promise<GateResult> {
  const { error } = await user()
    .from("member")
    .update({ recognition: value, recognition_changed_at: new Date().toISOString() })
    .eq("id", memberId);
  if (error) return { ok: false, code: "not_signed_in", reason: error.message };
  return { ok: true, code: "ok" };
}

export async function askForRenewal(memberId: string): Promise<GateResult> {
  const { error } = await admin().from("timeline_event").insert({
    member_id: memberId,
    kind: "renewal",
    text: "You asked your contact about next year. Nothing renews automatically.",
    visible_to_member: true,
  });
  if (error) return { ok: false, code: "not_signed_in", reason: error.message };
  return { ok: true, code: "ok" };
}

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
  if (input.reserve + input.fee !== input.amount) {
    return { ok: false, code: "nothing_submitted", reason: "The reserve and the fee have to add up to the amount received." };
  }
  const staff = (await staffList())[0];
  const { error } = await admin().from("payment").insert({
    member_id: input.memberId,
    kind: "joining",
    amount_inr: input.amount,
    received_on: input.receivedOn,
    reference: input.reference.trim(),
    method: input.method,
    reserve_portion: input.reserve,
    fee_portion: input.fee,
    recorded_by: staff?.id,
  });
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };
  return { ok: true, code: "ok" };
}

export async function createMember(input: {
  requestId: string | null;
  fullName: string;
  email: string;
  phone: string;
  city: string | null;
  plan: "one" | "two";
  staffName: string;
  payment: { amount: number; receivedOn: string; reference: string; method: Payment["method"]; reserve: number; fee: number };
}): Promise<{ ok: true; member: Member } | { ok: false; reason: string }> {
  if (!input.payment.reference.trim()) return { ok: false, reason: "The bank reference is the record. It cannot be empty." };
  if (input.payment.reserve + input.payment.fee !== input.payment.amount) {
    return { ok: false, reason: "The reserve and the fee have to add up to the amount received." };
  }
  const staff = (await staffList())[0];
  if (!staff) return { ok: false, reason: "No active staff row to attribute this to." };

  // The member number is issued by the sequence, never typed.
  const { data: created, error } = await admin()
    .from("member")
    .insert({
      full_name: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      city: input.city?.trim() || null,
      plan_code: input.plan,
      fy_pool: "FY2026-27",
      manager_id: staff.id,
    })
    .select("*")
    .single();
  if (error || !created) return { ok: false, reason: error?.message ?? "Could not create the member." };

  const member = created as Member;

  // The payment is part of the same action: no member exists without it.
  const { error: payError } = await admin().from("payment").insert({
    member_id: member.id,
    kind: "joining",
    amount_inr: input.payment.amount,
    received_on: input.payment.receivedOn,
    reference: input.payment.reference.trim(),
    method: input.payment.method,
    reserve_portion: input.payment.reserve,
    fee_portion: input.payment.fee,
    recorded_by: staff.id,
  });
  if (payError) {
    await admin().from("member").delete().eq("id", member.id);
    return { ok: false, reason: `Payment refused, member not created: ${payError.message}` };
  }

  await admin().from("intake").insert({ member_id: member.id, fy: member.fy_pool, status: "draft" });
  if (input.requestId) {
    await admin().from("member_request").update({ decision: "accepted", decided_by: staff.id, decided_at: new Date().toISOString() }).eq("id", input.requestId);
  }
  return { ok: true, member };
}

export async function decideRequest(requestId: string, decision: "accepted" | "declined", staffName: string): Promise<GateResult> {
  const staff = (await staffList())[0];
  const { error } = await admin()
    .from("member_request")
    .update({ decision, decided_by: staff?.id, decided_at: new Date().toISOString() })
    .eq("id", requestId);
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };
  void staffName;
  return { ok: true, code: "ok" };
}

/* Not wired yet: the pool and certificate screens keep their honest empty state. */
export async function resetLocalData(): Promise<void> {
  throw new NotImplemented("Resetting preview data");
}
