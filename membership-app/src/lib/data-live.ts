"use client";

import { currentStage, nextStage, type Approval, type Stage, type Submission } from "./gate";
import { supabase } from "./supabase";

/**
 * Every read here runs as the signed-in user with the anon key. Nothing filters
 * by member_id on the client side as a security measure: the policies decide
 * what comes back, and this code only shapes it.
 */

export interface MemberRow {
  id: string;
  member_no: number;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  plan_code: "one" | "two";
  status: string;
  stage: Stage;
  joined_on: string;
  fy_pool: string;
  manager_id: string;
  recognition: "private" | "public";
  card_state: string;
}

export interface StaffRow {
  id: string;
  name: string;
  email: string;
  whatsapp: string | null;
  role: string;
}

export interface DocumentRow {
  id: string;
  label: string;
  period: string | null;
  status: "requested" | "received" | "verified" | "rejected" | "not_available";
  due_at: string | null;
  chases: number;
  note: string | null;
}

export interface Answer {
  question_code: string;
  section: string;
  prompt: string | null;
  value_text: string | null;
  data_class: string;
}

export interface Line {
  id: string;
  category: string;
  label: string;
  activity_value: number;
  activity_unit: string;
  tco2e: number;
  data_class: string;
  source_kind: string;
  manual_note: string | null;
}

export interface AssumptionRow {
  id: string;
  text: string;
  consequence: string;
  status: "open" | "confirmed" | "corrected";
  confirmed_at: string | null;
}

export interface LedgerRow {
  id: string;
  version: number;
  status: string;
  method_version: string;
  total_tco2e: number;
  margin_tco2e: number;
  credit_need_tco2e: number;
  published_at: string | null;
  limitations: string[] | null;
  lines: Line[];
  assumptions: AssumptionRow[];
  exclusions: Array<{ id: string; text: string; reason: string }>;
}

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export async function signedInEmail(): Promise<string | null> {
  const { data } = await supabase().auth.getUser();
  return data.user?.email ?? null;
}

export async function signOut(): Promise<void> {
  await supabase().auth.signOut();
}

export async function sendMagicLink(email: string): Promise<void> {
  const { error } = await supabase().auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${window.location.origin}/account/` },
  });
  if (error) throw new Error(error.message);
}

export async function myMember(): Promise<MemberRow | null> {
  const { data, error } = await supabase().from("member").select("*").limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as MemberRow) ?? null;
}

export async function myStaff(): Promise<StaffRow | null> {
  const { data: auth } = await supabase().auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await supabase()
    .from("staff")
    .select("id, name, email, whatsapp, role")
    .eq("user_id", auth.user.id)
    .eq("active", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as StaffRow) ?? null;
}

export async function stageState(memberId: string): Promise<{ stage: Stage; submissions: Submission[]; approvals: Approval[] }> {
  const [subs, apps] = await Promise.all([
    supabase().from("stage_submission").select("stage, submitted_at").eq("member_id", memberId),
    supabase().from("stage_approval").select("from_stage, to_stage, approved_at").eq("member_id", memberId).order("approved_at"),
  ]);
  const submissions = (subs.data as Submission[]) ?? [];
  const approvals = (apps.data as Approval[]) ?? [];
  return { stage: currentStage(approvals), submissions, approvals };
}

export async function intake(): Promise<{ id: string; status: string; answers: Answer[] } | null> {
  const { data, error } = await supabase().from("intake").select("id, status").limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const answers = check(
    await supabase()
      .from("intake_answer")
      .select("question_code, section, prompt, value_text, data_class")
      .eq("intake_id", data.id)
      .order("question_code"),
  ) as Answer[];
  return { id: data.id as string, status: data.status as string, answers };
}

export async function saveAnswer(intakeId: string, code: string, value: string): Promise<void> {
  const { error } = await supabase()
    .from("intake_answer")
    .update({ value_text: value, answered_at: new Date().toISOString(), answered_by: "member" })
    .eq("intake_id", intakeId)
    .eq("question_code", code);
  if (error) throw new Error(error.message);
}

export async function documents(): Promise<DocumentRow[]> {
  return check(
    await supabase().from("document").select("id, label, period, status, due_at, chases, note").order("due_at"),
  ) as DocumentRow[];
}

export async function markUnavailable(id: string): Promise<void> {
  const { error } = await supabase()
    .from("document")
    .update({ status: "not_available", note: "Marked unavailable by the member." })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function submitStage(memberId: string, stage: "intake" | "documents" | "footprint"): Promise<void> {
  const { error } = await supabase().from("stage_submission").insert({ member_id: memberId, stage });
  if (error) throw new Error(error.message);
}

export async function ledger(): Promise<LedgerRow | null> {
  const { data, error } = await supabase()
    .from("ledger")
    .select("*")
    .in("status", ["published", "superseded"])
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const [lines, assumptions, exclusions] = await Promise.all([
    supabase().from("ledger_line").select("*").eq("ledger_id", data.id),
    supabase().from("assumption").select("*").eq("ledger_id", data.id),
    supabase().from("exclusion").select("*").eq("ledger_id", data.id),
  ]);
  return {
    ...(data as LedgerRow),
    lines: (lines.data as Line[]) ?? [],
    assumptions: (assumptions.data as AssumptionRow[]) ?? [],
    exclusions: (exclusions.data as LedgerRow["exclusions"]) ?? [],
  };
}

export async function confirmAssumption(id: string, action: "confirmed" | "corrected", who: string): Promise<void> {
  const { error } = await supabase()
    .from("assumption")
    .update({ status: action, confirmed_at: new Date().toISOString(), confirmed_by: who })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function setRecognition(memberId: string, value: "private" | "public"): Promise<void> {
  const { error } = await supabase()
    .from("member")
    .update({ recognition: value, recognition_changed_at: new Date().toISOString() })
    .eq("id", memberId);
  if (error) throw new Error(error.message);
}

export async function poolNote(fy: string): Promise<{ quarter: string; text: string; published_at: string } | null> {
  const { data } = await supabase()
    .from("pool_note")
    .select("quarter, text, published_at")
    .eq("fy", fy)
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as { quarter: string; text: string; published_at: string }) ?? null;
}

export async function poolTotal(fy: string): Promise<number> {
  const { data } = await supabase().from("pool").select("total_tco2e").eq("fy", fy).maybeSingle();
  return Number(data?.total_tco2e ?? 0);
}

export async function allMembers(): Promise<MemberRow[]> {
  return check(await supabase().from("member").select("*").order("member_no")) as MemberRow[];
}

export async function pendingApprovals(): Promise<
  Array<{ member: MemberRow; fromStage: Stage; toStage: Stage | null; submittedAt: string }>
> {
  const members = await allMembers();
  const rows: Array<{ member: MemberRow; fromStage: Stage; toStage: Stage | null; submittedAt: string }> = [];
  for (const member of members) {
    const state = await stageState(member.id);
    const to = nextStage(state.stage);
    if (!to) continue;
    const submission = state.submissions.find((s) => s.stage === state.stage);
    if (!submission) continue;
    rows.push({ member, fromStage: state.stage, toStage: to, submittedAt: submission.submitted_at });
  }
  return rows.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
}

export async function approve(memberId: string, toStage: Stage, note: string): Promise<void> {
  const { error } = await supabase().rpc("approve_stage", { p_member: memberId, p_to: toStage, p_note: note || null });
  if (error) throw new Error(error.message);
}

export async function payments(memberId: string) {
  return check(
    await supabase()
      .from("payment")
      .select("id, amount_inr, received_on, reference, method, kind")
      .eq("member_id", memberId)
      .order("received_on", { ascending: false }),
  ) as Array<{ id: string; amount_inr: number; received_on: string; reference: string; method: string; kind: string }>;
}

export async function requests() {
  return check(
    await supabase()
      .from("member_request")
      .select("id, name, email, city, plan_interest, decision, mail_state, created_at")
      .order("created_at", { ascending: false }),
  ) as Array<Record<string, unknown>>;
}

/* ───────────── admin: ledgers ───────────── */

export interface AdminLedger extends LedgerRow {
  member_id: string;
}

export async function adminLedgers(): Promise<AdminLedger[]> {
  const { data, error } = await supabase().from("ledger").select("*").order("fy").order("version", { ascending: false });
  if (error) throw new Error(error.message);
  const rows: AdminLedger[] = [];
  for (const l of (data ?? []) as AdminLedger[]) {
    const [lines, assumptions] = await Promise.all([
      supabase().from("ledger_line").select("*").eq("ledger_id", l.id),
      supabase().from("assumption").select("*").eq("ledger_id", l.id),
    ]);
    rows.push({
      ...l,
      lines: (lines.data as Line[]) ?? [],
      assumptions: (assumptions.data as AssumptionRow[]) ?? [],
      exclusions: [],
    });
  }
  return rows;
}
