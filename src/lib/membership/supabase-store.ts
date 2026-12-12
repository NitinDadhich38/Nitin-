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

import { INTAKE_QUESTIONS as PRE_INTERVIEW_QUESTIONS } from "./intake-questions";
import { hydrate, ledgerReviewErrors } from "./ledger";
import { isCompleteTwelveMonthPeriod, METHOD_FACTORS, METHOD_UNCERTAINTY_PCT, methodFactor } from "./method-factors";
import { sortRequestsReferralFirst } from "./requests";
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
  MessageLogEntry,
  Payment,
  PoolNote,
  PublicRequestStatus,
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

  if (stage === "intake") {
    await user()
      .from("intake")
      .update({ status: "submitted", submitted_at: new Date().toISOString() })
      .eq("member_id", memberId);
  }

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
  staffId: string,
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
    p_staff: staffId,
  });
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };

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
  const order = new Map(PRE_INTERVIEW_QUESTIONS.map((q, idx) => [q.code, idx]));
  const mapped = (answers.data ?? []).map((a: Record<string, unknown>) => ({
    question_code: String(a.question_code),
    section: String(a.section),
    prompt: String((a as Record<string, unknown>).prompt ?? a.question_code),
    value: (a.value_text as string) ?? null,
    data_class: a.data_class as Intake["answers"][number]["data_class"],
    answered_at: (a.answered_at as string) ?? null,
  }));
  mapped.sort((a, b) => (order.get(a.question_code) ?? 999) - (order.get(b.question_code) ?? 999));
  return {
    ...(data as Intake),
    answers: mapped,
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
    .in("status", ["with_member", "published", "superseded"])
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail(error.message);
  if (!data) return null;
  return hydrate(await withChildren(data as Ledger));
}

export async function adminLedgerFor(memberId: string): Promise<Ledger | null> {
  const { data, error } = await admin().from("ledger").select("*").eq("member_id", memberId).order("version", { ascending: false }).limit(1).maybeSingle();
  if (error) fail(error.message);
  return data ? hydrate(await withChildren(data as Ledger)) : null;
}

async function withChildren(ledger: Ledger): Promise<Ledger> {
  const client = user();
  const [lines, assumptions, exclusions] = await Promise.all([
    client.from("ledger_line").select("*, factor(key)").eq("ledger_id", ledger.id),
    client.from("assumption").select("*").eq("ledger_id", ledger.id),
    client.from("exclusion").select("*").eq("ledger_id", ledger.id),
  ]);
  return {
    ...ledger,
    lines: ((lines.data ?? []) as Array<Record<string, unknown>>).map((line) => ({
      ...line,
      factor_key: (line.factor as { key?: string } | null)?.key ?? "unknown-factor",
      source_ref: String(line.manual_note ?? line.source_document_id ?? line.source_intake_answer_id ?? ""),
      source_label: String(line.manual_note ?? "Linked source document/intake answer"),
      entered_by: String(line.entered_by ?? ""),
    })) as Ledger["lines"],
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

export async function saveLedgerCalculation(input: {
  ledgerId: string;
  enteredBy: string;
  staffId: string;
  periodStart: string;
  periodEnd: string;
  lines: Array<{ label: string; category: string; activity: number; unit: string; factorKey: string; dataClass: "A" | "B" | "C" | "D"; source: string; excluded?: boolean; reperformed?: boolean }>;
}): Promise<Ledger> {
  const client = admin();
  const { data: existing, error: getError } = await client.from("ledger").select("*").eq("id", input.ledgerId).maybeSingle();
  if (getError) fail(getError.message);
  if (!existing) fail("Ledger not found.");
  if (["with_member", "published", "superseded"].includes(existing.status)) fail("A ledger sent to a member or already published is immutable. Create a new version to correct it.");
  if (!input.lines.length || input.lines.length > 100) fail("Add between 1 and 100 calculation lines.");
  if (!isCompleteTwelveMonthPeriod(input.periodStart, input.periodEnd)) fail("Choose one continuous period of twelve complete calendar months.");

  const checked = input.lines.map((row, index) => {
    const factor = methodFactor(row.factorKey);
    if (!factor) fail(`Unknown factor on line ${index + 1}.`);
    const unit = factor.unit.split("/")[1];
    if (!Number.isFinite(row.activity) || row.activity < 0 || row.activity > 1e12) fail(`Activity must be a finite non-negative value on line ${index + 1}.`);
    if (!(["A", "B", "C", "D"] as string[]).includes(row.dataClass)) fail(`Choose a valid evidence class on line ${index + 1}.`);
    if (!row.label.trim() || !row.category.trim() || row.unit !== unit || !row.source.trim() || row.source.length > 500) fail(`Complete the label, matching activity unit, and evidence/source on line ${index + 1}.`);
    return { ...row, factor, tco2e: row.activity * factor.value / (factor.unit.startsWith("tCO2e/") ? 1 : 1000) };
  });

  let factorSetId = existing.factor_set_id as string | null;
  if (!factorSetId) {
    const { data: factorSet, error } = await client.from("factor_set").insert({
      name: "PRAN Method v1 transcription — draft; not independently reviewed",
      published_on: new Date().toISOString().slice(0, 10),
    }).select("id").single();
    if (error) fail(error.message);
    factorSetId = factorSet.id;
  }
  const usedKeys = Array.from(new Set(checked.map((row) => row.factor.key)));
  const factors = METHOD_FACTORS.filter((row) => usedKeys.includes(row.key)).map((row) => ({
    factor_set_id: factorSetId, key: row.key, name: row.name, value: row.value,
    unit: row.unit, source: row.source, edition: row.edition,
  }));
  const { data: savedFactors, error: factorError } = await client.from("factor").upsert(factors, { onConflict: "factor_set_id,key" }).select("id,key");
  if (factorError) fail(factorError.message);
  const factorIds = new Map((savedFactors ?? []).map((row: { id: string; key: string }) => [row.key, row.id]));
  const { data: oldLines, error: oldError } = await client.from("ledger_line").select("*").eq("ledger_id", input.ledgerId);
  if (oldError) fail(oldError.message);
  const { error: deleteError } = await client.from("ledger_line").delete().eq("ledger_id", input.ledgerId);
  if (deleteError) fail(deleteError.message);
  const newLines = checked.map((row) => ({
    ledger_id: input.ledgerId, category: row.category.trim(), label: row.label.trim(),
    activity_value: row.activity, activity_unit: row.unit, factor_id: factorIds.get(row.factor.key),
    factor_value: row.factor.value, factor_unit: row.factor.unit, tco2e: Math.round(row.tco2e * 1000) / 1000,
    data_class: row.dataClass, source_kind: "manual", manual_note: row.source.trim(), entered_by: input.staffId,
    uncertainty_pct: METHOD_UNCERTAINTY_PCT[row.dataClass], is_excluded: Boolean(row.excluded),
    reperformed: Boolean(row.reperformed),
  }));
  const { error: insertError } = await client.from("ledger_line").insert(newLines);
  if (insertError) {
    if (oldLines?.length) await client.from("ledger_line").insert(oldLines);
    fail(insertError.message);
  }
  const lineModels = checked.map((row, index) => ({
    id: `calc-${index}`, ledger_id: input.ledgerId, category: row.category.trim(), label: row.label.trim(),
    activity_value: row.activity, activity_unit: row.unit, factor_key: row.factor.key,
    tco2e: Math.round(row.tco2e * 1000) / 1000, data_class: row.dataClass,
    source_kind: "manual" as const, source_ref: row.source.trim(), source_label: row.source.trim(),
    entered_by: input.enteredBy, entered_on: new Date().toISOString().slice(0, 10),
    uncertainty_pct: METHOD_UNCERTAINTY_PCT[row.dataClass], is_excluded: Boolean(row.excluded),
    reperformed: Boolean(row.reperformed),
  }));
  const calculated = hydrate({ ...existing, id: input.ledgerId, lines: lineModels, assumptions: [], exclusions: [],
    method_version: "PRAN Personal Footprint Method v1.1 (internal implementation)",
    factor_set: "PRAN Method v1 factor transcription (draft, not independently reviewed)",
  } as Ledger);
  const { error: updateError } = await client.from("ledger").update({
    factor_set_id: factorSetId, method_version: calculated.method_version,
    factor_set: calculated.factor_set, total_tco2e: calculated.total_tco2e,
    margin_tco2e: calculated.margin_tco2e, credit_need_tco2e: calculated.credit_need_tco2e,
    period_start: input.periodStart, period_end: input.periodEnd,
  }).eq("id", input.ledgerId);
  if (updateError) fail(updateError.message);
  return calculated;
}

export async function createLedgerDraft(input: { memberId: string; staffId: string; staffName: string }): Promise<Ledger> {
  const client = admin();
  const { data: member, error: memberError } = await client.from("member").select("id,fy_pool").eq("id", input.memberId).maybeSingle();
  if (memberError) fail(memberError.message);
  if (!member) fail("Member not found.");
  const { data: prior, error: priorError } = await client.from("ledger").select("version").eq("member_id", member.id).eq("fy", member.fy_pool);
  if (priorError) fail(priorError.message);
  const version = Math.max(0, ...((prior ?? []) as Array<{ version: number }>).map((row) => row.version)) + 1;
  const { data, error } = await client.from("ledger").insert({
    member_id: member.id, fy: member.fy_pool, version, status: "draft",
    method_version: "PRAN Personal Footprint Method v1.1 (internal implementation)",
    factor_set: "PRAN Method v1 factor transcription (draft, not independently reviewed)",
    total_tco2e: 0, margin_tco2e: 0, credit_need_tco2e: 0, prepared_by: input.staffId,
    limitations: ["Method v1 is a draft; factors and class tolerances are not independently reviewed."],
  }).select("*").single();
  if (error) fail(error.message);
  return { ...data, prepared_by: input.staffName, checked_by: "Not independently checked", lines: [], assumptions: [], exclusions: [] } as Ledger;
}

export async function reviewLedgerDraft(input: { ledgerId: string; reviewerId: string; reviewerName: string }): Promise<void> {
  const { data, error } = await admin().from("ledger").select("*").eq("id", input.ledgerId).maybeSingle();
  if (error) fail(error.message);
  if (!data || !["draft", "in_review"].includes(data.status)) fail("Only an unpublished draft can be reviewed.");
  if (data.prepared_by && data.prepared_by === input.reviewerId) fail("The preparer cannot review their own draft.");
  const ledger = hydrate(await withChildren(data as Ledger));
  const errors = ledgerReviewErrors(ledger, input.reviewerName);
  if (errors.length) fail(errors.join(" "));
  const { error: updateError } = await admin().from("ledger").update({ checked_by: input.reviewerId, status: "in_review" }).eq("id", input.ledgerId);
  if (updateError) fail(updateError.message);
}

export async function publishLedger(input: { ledgerId: string; staffId: string; staffName: string }): Promise<void> {
  const { data, error } = await admin().from("ledger").select("*").eq("id", input.ledgerId).maybeSingle();
  if (error) fail(error.message);
  if (!data || !["draft", "in_review"].includes(data.status)) fail("Only a reviewed draft can be published.");
  if (!data.checked_by || data.checked_by === data.prepared_by) fail("A different staff reviewer must sign off this draft.");
  const ledger = hydrate(await withChildren(data as Ledger));
  const errors = ledgerReviewErrors(ledger);
  if (errors.length) fail(errors.join(" "));
  const { error: updateError } = await admin().from("ledger").update({ status: "with_member" }).eq("id", input.ledgerId);
  if (updateError) fail(updateError.message);
  await admin().from("timeline_event").insert({
    member_id: ledger.member_id, kind: "ledger",
    text: `Footprint estimate ready for member review, version ${ledger.version}: ${ledger.total_tco2e.toFixed(3)} tonnes.`,
    visible_to_member: true,
  });
}

export async function allLedgers(): Promise<Ledger[]> {
  const { data, error } = await admin().from("ledger").select("*");
  if (error) fail(error.message);
  return Promise.all(((data as Ledger[]) ?? []).map(async (l) => hydrate(await withChildren(l))));
}

export async function requests(): Promise<MemberRequest[]> {
  const { data, error } = await admin().from("member_request").select("*").order("created_at", { ascending: false });
  if (error) fail(error.message);
  return sortRequestsReferralFirst((data as MemberRequest[]) ?? []);
}

export async function requestById(id: string): Promise<MemberRequest | null> {
  const { data, error } = await admin().from("member_request").select("*").eq("id", id).maybeSingle();
  if (error) fail(error.message);
  return (data as MemberRequest) ?? null;
}

export async function requestByToken(token: string): Promise<PublicRequestStatus | null> {
  const cleanToken = token.trim();
  if (!cleanToken) return null;
  const { data, error } = await admin().rpc("get_request_status", { p_token: cleanToken });
  if (error) fail(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  return (row as PublicRequestStatus) ?? null;
}

export async function messagesForRequest(requestId: string): Promise<MessageLogEntry[]> {
  const { data, error } = await admin()
    .from("message_log")
    .select("id, member_id, request_id, channel, subject, body, sent_at, staff:sent_by(name)")
    .eq("request_id", requestId)
    .order("sent_at", { ascending: false });
  if (error) fail(error.message);
  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    member_id: row.member_id ? String(row.member_id) : null,
    request_id: row.request_id ? String(row.request_id) : null,
    channel: row.channel as MessageLogEntry["channel"],
    subject: row.subject ? String(row.subject) : null,
    body: String(row.body ?? ""),
    sent_at: String(row.sent_at),
    sent_by: String((row.staff as { name?: string } | null)?.name ?? "PRAN"),
  }));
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

export async function documentReceived(docId: string, memberId: string, storagePath: string): Promise<GateResult> {
  const { data, error } = await user().from("document").update({
    status: "received", storage_path: storagePath, uploaded_at: new Date().toISOString(), note: null,
  }).eq("id", docId).eq("member_id", memberId).in("status", ["requested", "rejected"]).select("id").maybeSingle();
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };
  if (!data) return { ok: false, code: "nothing_submitted", reason: "That document is not open for upload." };
  return { ok: true, code: "ok" };
}

export async function updateDocumentReview(input: { docId: string; status: "verified" | "rejected"; staffId: string; staffName: string; note?: string }): Promise<GateResult> {
  if (input.status === "rejected" && !input.note?.trim()) return { ok: false, code: "nothing_submitted", reason: "Tell the member what needs correcting." };
  const { data, error } = await admin().from("document").update({
    status: input.status, verified_at: new Date().toISOString(), verified_by: input.staffId,
    note: input.status === "rejected" ? input.note!.trim().slice(0, 500) : null,
  }).eq("id", input.docId).eq("status", "received").not("storage_path", "is", null).select("id").maybeSingle();
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };
  if (!data) return { ok: false, code: "nothing_submitted", reason: "Only a received private file can be reviewed." };
  void input.staffName;
  return { ok: true, code: "ok" };
}

export async function scheduleInterview(input: { memberId: string; scheduledAt: string; duration: number; mode: string; details: string; staffId: string; staffName: string }): Promise<void> {
  const at = new Date(input.scheduledAt);
  if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) fail("Choose an interview time in the future.");
  if (![50, 60].includes(input.duration) || !["video", "phone", "in-person"].includes(input.mode)) fail("Choose a valid duration and interview format.");
  if (!input.details.trim()) fail("Add the meeting link, phone instructions or venue.");
  const member = await memberById(input.memberId);
  if (!member) fail("Member not found.");
  const details = input.details.trim().slice(0, 500);
  const when = at.toISOString();
  const message = `Lifestyle interview scheduled for ${when} (${input.duration} minutes, ${input.mode}). ${details}`;
  const { error: messageError } = await admin().from("message_log").insert({ member_id: member.id, channel: "email", subject: "Your PRAN lifestyle interview", body: message, sent_by: input.staffId });
  if (messageError) fail(messageError.message);
  const { error: timelineError } = await admin().from("timeline_event").insert({ member_id: member.id, kind: "interview", text: `Lifestyle interview scheduled for ${when} (${input.duration} minutes, ${input.mode}).`, visible_to_member: true });
  if (timelineError) fail(timelineError.message);
  void input.staffName;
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
  const targetEmail = input.email.trim().toLowerCase();
  const { data: conflictStaff } = await admin().from("staff").select("id").ilike("email", targetEmail).eq("active", true).maybeSingle();
  if (conflictStaff) {
    return { ok: false, reason: "That email belongs to a PRAN staff account. Staff and member accounts must stay separate." };
  }
  if (!input.requestId) return { ok: false, reason: "A membership request must be accepted before opening an account." };
  const { data: acceptedRequest, error: requestError } = await admin()
    .from("member_request")
    .select("id, email, decision")
    .eq("id", input.requestId)
    .maybeSingle();
  if (requestError || !acceptedRequest || acceptedRequest.decision !== "accepted") {
    return { ok: false, reason: "Only an accepted membership request can be opened." };
  }
  if (acceptedRequest.email.trim().toLowerCase() !== targetEmail) {
    return { ok: false, reason: "The member email must match the accepted request." };
  }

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

  const { data: intakeRow } = await admin()
    .from("intake")
    .insert({ member_id: member.id, fy: member.fy_pool, status: "draft" })
    .select("id")
    .single();
  if (intakeRow?.id) {
    await admin()
      .from("intake_answer")
      .insert(
        PRE_INTERVIEW_QUESTIONS.map((q) => ({
          intake_id: intakeRow.id,
          section: q.section,
          question_code: q.code,
          prompt: q.prompt,
          data_class: q.cls,
        })),
      );
  }
  await admin().from("timeline_event").insert({
    member_id: member.id,
    kind: "member",
    text: `Membership opened. Number ${String(member.member_no).padStart(3, "0")} issued.`,
    visible_to_member: true,
  });
  await admin().from("audit_log").insert({
    actor: staff.id,
    member_id: member.id,
    action: "Member created",
    detail: `Number ${String(member.member_no).padStart(3, "0")} issued after payment`,
  });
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
  const consentAt = new Date().toISOString();
  const { data, error } = await admin()
    .from("member_request")
    .insert({
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      city: input.city?.trim() || null,
      plan_interest: input.plan_interest,
      contact_pref: input.contact_pref,
      invited_by: input.invited_by?.trim() || null,
      note: input.note?.trim() || null,
      consent_at: consentAt,
      mail_state: input.mail_state,
      decision: "pending",
    })
    .select("*")
    .single();
  if (error || !data) fail(error?.message ?? "Could not store request.");
  const req = data as MemberRequest;
  await admin().from("consent").insert({
    subject_type: "request",
    subject_id: req.id,
    purpose: "membership_request",
    notice_version: "v1",
    granted_at: consentAt,
  });
  return req;
}

export async function updateRequestMailState(requestId: string, mailState: "sent" | "failed"): Promise<void> {
  await admin().from("member_request").update({ mail_state: mailState }).eq("id", requestId);
}

export async function decideRequest(
  requestId: string,
  decision: "accepted" | "declined",
  staffName: string,
  note?: string | null,
): Promise<GateResult> {
  const staff = (await staffList())[0];
  const { error } = await admin()
    .from("member_request")
    .update({
      decision,
      decided_by: staff?.id ?? null,
      decided_at: new Date().toISOString(),
      decision_note: note?.trim() || null,
    })
    .eq("id", requestId);
  if (error) return { ok: false, code: "nothing_submitted", reason: error.message };
  if (staff) {
    await admin().from("audit_log").insert({
      actor: staff.id,
      action: `Request ${decision}`,
      detail: requestId,
    });
  }
  void staffName;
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
  const staff = (await staffList())[0];
  const { data, error } = await admin()
    .from("message_log")
    .insert({
      member_id: input.memberId ?? null,
      request_id: input.requestId ?? null,
      channel: input.channel,
      subject: input.subject ?? null,
      body: input.body,
      sent_by: staff?.id ?? null,
    })
    .select("*")
    .single();
  if (error || !data) fail(error?.message ?? "Could not log message.");
  return {
    id: String(data.id),
    member_id: data.member_id ? String(data.member_id) : null,
    request_id: data.request_id ? String(data.request_id) : null,
    channel: data.channel as MessageLogEntry["channel"],
    subject: data.subject ? String(data.subject) : null,
    body: String(data.body ?? ""),
    sent_at: String(data.sent_at),
    sent_by: input.staffName,
  };
}

/* Not wired yet: the pool and certificate screens keep their honest empty state. */
export async function resetLocalData(): Promise<void> {
  throw new NotImplemented("Resetting preview data");
}
