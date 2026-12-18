/**
 * Types for the PRAN membership system.
 *
 * These mirror the tables in supabase/migrations/20261211000000_membership_system.sql
 * one for one. The SQL is the system of record; these are the shapes the app
 * reads. Where a field is derived (member status, ledger totals) the SQL
 * trigger or the function named beside it is the authority.
 */

export type Stage = "intake" | "documents" | "footprint" | "certificate";

export type DataClass = "A" | "B" | "C" | "D";

export type PlanCode = "one" | "two";

export type Recognition = "private" | "public";

export interface Staff {
  id: string;
  name: string;
  role: "owner" | "staff";
  whatsapp: string;
  email: string;
  active: boolean;
}

export interface MemberRequest {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string | null;
  plan_interest: PlanCode | "undecided";
  contact_pref: "whatsapp" | "call" | "email";
  invited_by: string | null;
  note: string | null;
  consent_at: string;
  mail_state: "sent" | "failed";
  decision: "pending" | "accepted" | "declined";
  decided_by: string | null;
  decided_at: string | null;
  decision_note?: string | null;
  status_token: string;
  created_at: string;
}

export interface PublicRequestStatus {
  id: string;
  name: string;
  plan_interest: PlanCode | "undecided";
  contact_pref: "whatsapp" | "call" | "email";
  has_referral: boolean;
  decision: "pending" | "accepted" | "declined";
  decided_at: string | null;
  created_at: string;
  member_opened: boolean;
}

export interface MessageLogEntry {
  id: string;
  member_id: string | null;
  request_id: string | null;
  channel: "whatsapp" | "email" | "call";
  subject: string | null;
  body: string;
  sent_at: string;
  sent_by: string;
}

export interface Member {
  id: string;
  member_no: number;
  full_name: string;
  email: string;
  phone: string;
  city: string | null;
  plan_code: PlanCode;
  joined_on: string;
  fy_pool: string;
  manager_id: string;
  backup_manager_id: string | null;
  recognition: Recognition;
  recognition_changed_at: string;
  card_state: "not_ordered" | "engraved" | "dispatched" | "delivered";
  /** Issued by the database from a sequence. Never typed, never reused. */
  status: "open" | "intake" | "documents" | "footprint" | "in_pool" | "certified" | "renewal";
}

export interface StageSubmission {
  id: string;
  member_id: string;
  stage: Stage;
  submitted_at: string;
  note: string | null;
}

export interface StageApproval {
  id: string;
  member_id: string;
  from_stage: Stage;
  to_stage: Stage;
  approved_by: string;
  approved_at: string;
  note: string | null;
}

export interface Payment {
  id: string;
  member_id: string;
  kind: "joining" | "renewal" | "occasion" | "topup";
  amount_inr: number;
  received_on: string;
  reference: string;
  method: "neft" | "rtgs" | "upi" | "cheque";
  reserve_portion: number;
  fee_portion: number;
  recorded_by: string;
  reverses_payment_id: string | null;
  note: string | null;
}

export interface IntakeAnswer {
  question_code: string;
  section: string;
  prompt: string;
  value: string | null;
  data_class: DataClass;
  answered_at: string | null;
}

export interface Intake {
  id: string;
  member_id: string;
  fy: string;
  status: "draft" | "submitted";
  started_at: string;
  submitted_at: string | null;
  version: number;
  answers: IntakeAnswer[];
}

export interface DocumentRow {
  id: string;
  member_id: string;
  fy: string;
  kind: string;
  label: string;
  period: string;
  status: "requested" | "received" | "verified" | "rejected" | "not_available";
  due_at: string;
  uploaded_at: string | null;
  verified_at: string | null;
  verified_by: string | null;
  chases: number;
  storage_path: string | null;
  note: string | null;
}

export interface Factor {
  key: string;
  name: string;
  value: number;
  unit: string;
  source: string;
  edition: string;
}

export interface LedgerLine {
  id: string;
  ledger_id: string;
  category: string;
  label: string;
  activity_value: number;
  activity_unit: string;
  factor_key: string;
  tco2e: number;
  data_class: DataClass;
  source_kind: "document" | "intake" | "manual";
  source_ref: string;
  source_label: string;
  entered_by: string;
  entered_on: string;
  uncertainty_pct: number;
  reperformed?: boolean;
  is_excluded: boolean;
}

export interface Assumption {
  id: string;
  ledger_id: string;
  text: string;
  consequence: string;
  status: "open" | "confirmed" | "corrected";
  confirmed_at: string | null;
  confirmed_by: string | null;
}

export interface Exclusion {
  id: string;
  ledger_id: string;
  text: string;
  reason: string;
}

export interface Ledger {
  id: string;
  member_id: string;
  fy: string;
  period_start?: string | null;
  period_end?: string | null;
  version: number;
  status: "draft" | "in_review" | "with_member" | "published" | "superseded";
  method_version: string;
  factor_set: string;
  total_tco2e: number;
  margin_tco2e: number;
  credit_need_tco2e: number;
  published_at: string | null;
  published_by: string | null;
  prepared_by: string;
  checked_by: string;
  content_hash: string;
  limitations: string[];
  lines: LedgerLine[];
  assumptions: Assumption[];
  exclusions: Exclusion[];
}

export interface TimelineEvent {
  id: string;
  member_id: string;
  at: string;
  kind: string;
  text: string;
  visible_to_member: boolean;
}

export interface PoolNote {
  id: string;
  fy: string;
  quarter: string;
  published_at: string;
  text: string;
}

export interface PoolMember {
  member_id: string;
  ledger_id: string;
  tco2e: number;
  theme: "removals" | "community" | "balanced";
  included_at: string;
}

export interface Pool {
  fy: string;
  status: "open" | "locked" | "purchased" | "retired" | "closed";
  cut_off: string;
  total_tco2e: number;
  reserve_inr: number;
  members: PoolMember[];
}

export interface Certificate {
  id: string;
  member_id: string;
  fy: string;
  version: number;
  status: "draft" | "issued" | "reissued" | "revoked";
  issued_at: string | null;
  issued_by: string | null;
  tco2e: number | null;
  serial_start: string | null;
  serial_end: string | null;
  registry_id: string | null;
  content_hash: string | null;
}

export interface ActivityRow {
  id: string;
  at: string;
  actor: string;
  member_no: number | null;
  action: string;
  detail: string;
}
