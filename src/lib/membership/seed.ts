/**
 * Preview data for the local build.
 *
 * NONE OF THIS IS REAL. Member 003 is a composite written to exercise the
 * layout, the way the design document's specimen member was. No figure here
 * has been published to anyone, and the member pages say "illustrative" on
 * screen whenever this data is showing.
 *
 * The shape mirrors the SQL schema exactly, so replacing this file with rows
 * from a real Supabase project changes nothing above it.
 */

import { INTAKE_QUESTIONS as PRE_INTERVIEW_QUESTIONS } from "./intake-questions";
import type {
  ActivityRow,
  Assumption,
  Certificate,
  DocumentRow,
  Exclusion,
  Factor,
  Intake,
  Ledger,
  LedgerLine,
  Member,
  MemberRequest,
  Payment,
  Pool,
  PoolNote,
  StageApproval,
  StageSubmission,
  Staff,
  TimelineEvent,
} from "./types";

export const FY = "FY2026-27";

export const FACTORS: Factor[] = [
  {
    key: "grid_in_2025_26",
    name: "Grid electricity, India",
    value: 0.675,
    unit: "kgCO2e/kWh",
    source: "CEA CO2 Baseline Database for the Indian Power Sector",
    edition: "v22, August 2026, FY 2025-26",
  },
  {
    key: "t_and_d_2023_24",
    name: "Transmission and distribution losses",
    value: 0.1445,
    unit: "kgCO2e/kWh",
    source: "CEA General Review 2025 (17.63% system losses, 2023-24)",
    edition: "2025",
  },
  {
    key: "flight_business_longhaul",
    name: "Flight, business class, long haul",
    value: 0.4286,
    unit: "kgCO2e/passenger-km",
    source: "DESNZ greenhouse gas reporting conversion factors",
    edition: "2026",
  },
  {
    key: "flight_economy_longhaul",
    name: "Flight, economy class, long haul",
    value: 0.1928,
    unit: "kgCO2e/passenger-km",
    source: "DESNZ greenhouse gas reporting conversion factors",
    edition: "2026",
  },
  {
    key: "jet_fuel_combustion",
    name: "Jet fuel, combustion",
    value: 4.30649,
    unit: "kgCO2e/litre",
    source: "DESNZ greenhouse gas reporting conversion factors",
    edition: "2026",
  },
  {
    key: "jet_fuel_upstream",
    name: "Jet fuel, upstream (well to tank)",
    value: 0.52817,
    unit: "kgCO2e/litre",
    source: "DESNZ greenhouse gas reporting conversion factors",
    edition: "2026",
  },
  {
    key: "petrol_combustion",
    name: "Petrol, car",
    value: 2.3168,
    unit: "kgCO2e/litre",
    source: "DESNZ greenhouse gas reporting conversion factors",
    edition: "2026",
  },
  {
    key: "food_survey_default",
    name: "Household food, survey default",
    value: 2.45,
    unit: "tCO2e/person/year",
    source: "PRAN survey default, class D, replaced by a document when one exists",
    edition: "v1",
  },
  {
    key: "event_worksheet",
    name: "Event, from the event worksheet",
    value: 1,
    unit: "tCO2e per worksheet tonne",
    source: "PRAN event worksheet (guest travel, venue energy, catering)",
    edition: "v1",
  },
  {
    key: "manual_estimate",
    name: "Waste and water, manual estimate",
    value: 1,
    unit: "tCO2e per entered tonne",
    source: "Entered by a person, with a name against it",
    edition: "v1",
  },
];

export const STAFF: Staff[] = [
  {
    id: "staff-nitin",
    name: "Nitin Dadhich",
    role: "owner",
    whatsapp: "917296815012",
    email: "nitin@pranglobal.com",
    active: true,
  },
];

export const MEMBERS: Member[] = [
  {
    id: "m-001",
    member_no: 1,
    full_name: "Rohan Shetty",
    email: "rohan.shetty@example.com",
    phone: "+919800000001",
    city: "Bengaluru",
    plan_code: "two",
    joined_on: "2026-10-02",
    fy_pool: FY,
    manager_id: "staff-nitin",
    backup_manager_id: null,
    recognition: "public",
    recognition_changed_at: "2026-10-03",
    card_state: "delivered",
    status: "in_pool",
  },
  {
    id: "m-002",
    member_no: 2,
    full_name: "Meera Kapoor",
    email: "meera.kapoor@example.com",
    phone: "+919800000002",
    city: "Mumbai",
    plan_code: "two",
    joined_on: "2026-10-19",
    fy_pool: FY,
    manager_id: "staff-nitin",
    backup_manager_id: null,
    recognition: "private",
    recognition_changed_at: "2026-10-19",
    card_state: "dispatched",
    status: "footprint",
  },
  {
    id: "m-003",
    member_no: 3,
    full_name: "Vikram Sethi",
    email: "vikram.sethi@example.com",
    phone: "+919800000003",
    city: "New Delhi",
    plan_code: "two",
    joined_on: "2026-11-14",
    fy_pool: FY,
    manager_id: "staff-nitin",
    backup_manager_id: null,
    recognition: "private",
    recognition_changed_at: "2026-11-14",
    card_state: "engraved",
    status: "footprint",
  },
  {
    id: "m-004",
    member_no: 4,
    full_name: "Ananya Iyer",
    email: "ananya.iyer@example.com",
    phone: "+919800000004",
    city: "Chennai",
    plan_code: "one",
    joined_on: "2026-11-28",
    fy_pool: FY,
    manager_id: "staff-nitin",
    backup_manager_id: null,
    recognition: "private",
    recognition_changed_at: "2026-11-28",
    card_state: "not_ordered",
    status: "documents",
  },
  {
    id: "m-005",
    member_no: 5,
    full_name: "Kabir Malhotra",
    email: "kabir.malhotra@example.com",
    phone: "+919800000005",
    city: "Jodhpur",
    plan_code: "one",
    joined_on: "2026-12-08",
    fy_pool: FY,
    manager_id: "staff-nitin",
    backup_manager_id: null,
    recognition: "private",
    recognition_changed_at: "2026-12-08",
    card_state: "not_ordered",
    status: "intake",
  },
];

export const REQUESTS: MemberRequest[] = [
  {
    id: "req-001",
    name: "Sanya Bhatia",
    email: "sanya.bhatia@example.com",
    phone: "+919800000011",
    city: "Gurugram",
    plan_interest: "two",
    contact_pref: "whatsapp",
    invited_by: "Rohan Shetty",
    note: "Family office manages the household accounts.",
    consent_at: "2026-12-04T11:20:00+05:30",
    mail_state: "sent",
    decision: "pending",
    decided_by: null,
    decided_at: null,
    decision_note: null,
    status_token: "11111111-1111-4111-8111-111111111101",
    created_at: "2026-12-04T11:20:00+05:30",
  },
  {
    id: "req-002",
    name: "Dev Anand Rao",
    email: "dev.rao@example.com",
    phone: "+919800000012",
    city: "Hyderabad",
    plan_interest: "undecided",
    contact_pref: "call",
    invited_by: null,
    note: "Found the site through a friend.",
    consent_at: "2026-12-06T09:02:00+05:30",
    mail_state: "failed",
    decision: "pending",
    decided_by: null,
    decided_at: null,
    decision_note: null,
    status_token: "11111111-1111-4111-8111-111111111102",
    created_at: "2026-12-06T09:02:00+05:30",
  },
  {
    id: "req-003",
    name: "Ishaan Verma",
    email: "ishaan.verma@example.com",
    phone: "+919800000013",
    city: "Kolkata",
    plan_interest: "one",
    contact_pref: "email",
    invited_by: "Meera Kapoor",
    note: null,
    consent_at: "2026-12-09T17:45:00+05:30",
    mail_state: "sent",
    decision: "pending",
    decided_by: null,
    decided_at: null,
    decision_note: null,
    status_token: "11111111-1111-4111-8111-111111111103",
    created_at: "2026-12-09T17:45:00+05:30",
  },
];

export const PAYMENTS: Payment[] = [
  {
    id: "pay-001",
    member_id: "m-001",
    kind: "joining",
    amount_inr: 175000,
    received_on: "2026-10-01",
    reference: "NEFT/HDFC/20261001/884120",
    method: "neft",
    reserve_portion: 140000,
    fee_portion: 35000,
    recorded_by: "Nitin Dadhich",
    reverses_payment_id: null,
    note: "Preview amount. Not a published fee.",
  },
  {
    id: "pay-002",
    member_id: "m-002",
    kind: "joining",
    amount_inr: 175000,
    received_on: "2026-10-18",
    reference: "RTGS/ICICI/20261018/551907",
    method: "rtgs",
    reserve_portion: 140000,
    fee_portion: 35000,
    recorded_by: "Nitin Dadhich",
    reverses_payment_id: null,
    note: "Preview amount. Not a published fee.",
  },
  {
    id: "pay-003",
    member_id: "m-003",
    kind: "joining",
    amount_inr: 175000,
    received_on: "2026-11-13",
    reference: "NEFT/AXIS/20261113/220413",
    method: "neft",
    reserve_portion: 140000,
    fee_portion: 35000,
    recorded_by: "Nitin Dadhich",
    reverses_payment_id: null,
    note: "Preview amount. Not a published fee.",
  },
  {
    id: "pay-004",
    member_id: "m-004",
    kind: "joining",
    amount_inr: 175000,
    received_on: "2026-11-27",
    reference: "UPI/20261127/993012",
    method: "upi",
    reserve_portion: 140000,
    fee_portion: 35000,
    recorded_by: "Nitin Dadhich",
    reverses_payment_id: null,
    note: "Preview amount. Not a published fee.",
  },
  {
    id: "pay-005",
    member_id: "m-005",
    kind: "joining",
    amount_inr: 175000,
    received_on: "2026-12-07",
    reference: "NEFT/SBI/20261207/118840",
    method: "neft",
    reserve_portion: 140000,
    fee_portion: 35000,
    recorded_by: "Nitin Dadhich",
    reverses_payment_id: null,
    note: "Preview amount. Not a published fee.",
  },
];

export const STAGE_SUBMISSIONS: StageSubmission[] = [
  { id: "sub-1a", member_id: "m-001", stage: "intake", submitted_at: "2026-10-06T18:10:00+05:30", note: null },
  { id: "sub-1b", member_id: "m-001", stage: "documents", submitted_at: "2026-10-14T12:05:00+05:30", note: null },
  { id: "sub-1c", member_id: "m-001", stage: "footprint", submitted_at: "2026-10-24T09:40:00+05:30", note: null },
  { id: "sub-2a", member_id: "m-002", stage: "intake", submitted_at: "2026-10-23T20:15:00+05:30", note: null },
  { id: "sub-2b", member_id: "m-002", stage: "documents", submitted_at: "2026-11-02T16:30:00+05:30", note: null },
  {
    id: "sub-2c",
    member_id: "m-002",
    stage: "footprint",
    submitted_at: "2026-12-09T21:05:00+05:30",
    note: "Confirmed all three assumptions. The event was a single day.",
  },
  { id: "sub-3a", member_id: "m-003", stage: "intake", submitted_at: "2026-11-18T19:22:00+05:30", note: null },
  { id: "sub-3b", member_id: "m-003", stage: "documents", submitted_at: "2026-11-26T15:45:00+05:30", note: null },
  { id: "sub-4a", member_id: "m-004", stage: "intake", submitted_at: "2026-12-02T10:30:00+05:30", note: null },
  {
    id: "sub-4b",
    member_id: "m-004",
    stage: "documents",
    submitted_at: "2026-12-10T18:12:00+05:30",
    note: "The flat is rented, so there is no ownership document.",
  },
];

export const STAGE_APPROVALS: StageApproval[] = [
  { id: "apr-1a", member_id: "m-001", from_stage: "intake", to_stage: "documents", approved_by: "Nitin Dadhich", approved_at: "2026-10-07T10:00:00+05:30", note: "Interview done on 7 October." },
  { id: "apr-1b", member_id: "m-001", from_stage: "documents", to_stage: "footprint", approved_by: "Nitin Dadhich", approved_at: "2026-10-15T09:30:00+05:30", note: null },
  { id: "apr-1c", member_id: "m-001", from_stage: "footprint", to_stage: "certificate", approved_by: "Nitin Dadhich", approved_at: "2026-10-25T11:15:00+05:30", note: "Published v1 on 25 October." },
  { id: "apr-2a", member_id: "m-002", from_stage: "intake", to_stage: "documents", approved_by: "Nitin Dadhich", approved_at: "2026-10-24T09:00:00+05:30", note: null },
  { id: "apr-2b", member_id: "m-002", from_stage: "documents", to_stage: "footprint", approved_by: "Nitin Dadhich", approved_at: "2026-11-03T10:20:00+05:30", note: null },
  { id: "apr-3a", member_id: "m-003", from_stage: "intake", to_stage: "documents", approved_by: "Nitin Dadhich", approved_at: "2026-11-19T09:15:00+05:30", note: "Interview on 19 November, 45 minutes." },
  { id: "apr-3b", member_id: "m-003", from_stage: "documents", to_stage: "footprint", approved_by: "Nitin Dadhich", approved_at: "2026-11-27T10:05:00+05:30", note: null },
  { id: "apr-4a", member_id: "m-004", from_stage: "intake", to_stage: "documents", approved_by: "Nitin Dadhich", approved_at: "2026-12-03T09:45:00+05:30", note: null },
];

const INTAKE_QUESTIONS: Array<{ section: string; code: string; prompt: string; cls: "A" | "B" | "C" | "D" }> = [
  { section: "Household", code: "H1", prompt: "How many people live in the household?", cls: "B" },
  { section: "Household", code: "H2", prompt: "How many homes do you keep, and are they all occupied through the year?", cls: "B" },
  { section: "Household", code: "H3", prompt: "Roughly what is the monthly electricity bill in each home?", cls: "B" },
  { section: "Household", code: "H4", prompt: "Is there a diesel generator, and how often does it run?", cls: "C" },
  { section: "Travel", code: "T1", prompt: "Roughly how many flights did you take, and were they long haul?", cls: "B" },
  { section: "Travel", code: "T2", prompt: "Was any of that travel on a private or chartered aircraft?", cls: "A" },
  { section: "Travel", code: "T3", prompt: "How many cars, and roughly how much fuel in a month?", cls: "B" },
  { section: "Events", code: "E1", prompt: "Was there a family event this year, and roughly how many guests?", cls: "C" },
  { section: "Events", code: "E2", prompt: "Did guests travel by air, and from where?", cls: "C" },
  { section: "Food", code: "F1", prompt: "Does the household eat meat, and how often?", cls: "D" },
  { section: "Food", code: "F2", prompt: "Roughly what does the household spend on groceries in a month?", cls: "D" },
  { section: "Boundary", code: "B1", prompt: "Is there a family business whose aircraft or cars you also use?", cls: "B" },
  { section: "Recognition", code: "R1", prompt: "If a certificate is issued, should your name sit alongside your number, or only the number?", cls: "B" },
  { section: "Recognition", code: "R2", prompt: "Anything else you would want the record to show?", cls: "C" },
];

const INTAKE_ANSWERS_003: Record<string, string> = {
  H1: "Four of us, plus my mother for part of the year.",
  H2: "Two homes. Delhi all year, the hill house from April to June and again in December.",
  H3: "Delhi is around 3,200 units a month in summer. The hill house much less, maybe 800.",
  H4: "Yes, in Delhi. It runs during outages, maybe twenty hours in the year.",
  T1: "About forty flights. Delhi to London twice, Singapore three times, the rest domestic.",
  T2: "Twice, on a friend's aircraft, Delhi to Goa and back.",
  T3: "Three cars. Two petrol, one electric. Roughly 320 litres a month between them.",
  E1: "My daughter's wedding in February. About four hundred guests.",
  E2: "Yes, a third came from abroad, mostly from the Gulf and London.",
  F1: "We eat meat, maybe three times a week.",
  F2: "Around 45,000 rupees a month.",
  B1: "The business has an aircraft and two cars. The aircraft fuel is in the company's own reporting.",
  R1: "Number only. Not my name.",
  R2: "Nothing beyond the number.",
};

function intakeFor(memberId: string, answers: Record<string, string>, status: "draft" | "submitted", started: string, submitted: string | null): Intake {
  return {
    id: `intake-${memberId}`,
    member_id: memberId,
    fy: FY,
    status,
    started_at: started,
    submitted_at: submitted,
    version: 1,
    answers: INTAKE_QUESTIONS.map((q) => ({
      question_code: q.code,
      section: q.section,
      prompt: q.prompt,
      value: answers[q.code] ?? null,
      data_class: q.cls,
      answered_at: answers[q.code] ? started : null,
    })),
  };
}

function preInterviewIntakeFor(
  memberId: string,
  answers: Record<string, string>,
  status: "draft" | "submitted",
  started: string,
  submitted: string | null,
): Intake {
  return {
    id: `intake-${memberId}`,
    member_id: memberId,
    fy: FY,
    status,
    started_at: started,
    submitted_at: submitted,
    version: 1,
    answers: PRE_INTERVIEW_QUESTIONS.map((q) => ({
      question_code: q.code,
      section: q.section,
      prompt: q.prompt,
      value: answers[q.code] ?? null,
      data_class: q.cls,
      answered_at: answers[q.code] ? started : null,
    })),
  };
}

export const INTAKES: Intake[] = [
  intakeFor("m-001", { H1: "Five.", H2: "One home.", H3: "About 5,500 units a month.", T1: "About ninety flights, mostly long haul.", T3: "Four cars.", E1: "A wedding in November, 250 guests.", F1: "Yes.", R1: "Name and number." }, "submitted", "2026-10-03T10:00:00+05:30", "2026-10-06T18:10:00+05:30"),
  intakeFor("m-002", { H1: "Three.", H2: "One home in Mumbai.", H3: "About 3,900 units a month.", T1: "About sixty flights.", T3: "Two cars.", E1: "A launch party, 120 guests.", F1: "Mostly vegetarian.", R1: "Number only." }, "submitted", "2026-10-20T09:00:00+05:30", "2026-10-23T20:15:00+05:30"),
  intakeFor("m-003", INTAKE_ANSWERS_003, "submitted", "2026-11-15T08:30:00+05:30", "2026-11-18T19:22:00+05:30"),
  intakeFor("m-004", { H1: "Two.", H2: "A rented flat in Chennai.", H3: "About 1,100 units a month.", T1: "Six flights, all domestic.", T3: "One car.", E1: "No event.", F1: "Yes, occasionally.", R1: "Number only." }, "submitted", "2026-11-29T09:00:00+05:30", "2026-12-02T10:30:00+05:30"),
  preInterviewIntakeFor("m-005", { P2_HOUSEHOLD: "Four." }, "draft", "2026-12-09T20:00:00+05:30", null),
];

export const DOCUMENTS: DocumentRow[] = [
  { id: "doc-301", member_id: "m-003", fy: FY, kind: "electricity", label: "Electricity bill, Delhi home", period: "Apr 2026 to Nov 2026", status: "verified", due_at: "2026-11-24", uploaded_at: "2026-11-20T11:00:00+05:30", verified_at: "2026-11-22T10:00:00+05:30", verified_by: "Nitin Dadhich", chases: 0, storage_path: "member/m-003/electricity-delhi.pdf", note: null },
  { id: "doc-302", member_id: "m-003", fy: FY, kind: "electricity", label: "Electricity bill, hill house", period: "Apr 2026 to Nov 2026", status: "verified", due_at: "2026-11-24", uploaded_at: "2026-11-20T11:04:00+05:30", verified_at: "2026-11-22T10:05:00+05:30", verified_by: "Nitin Dadhich", chases: 0, storage_path: "member/m-003/electricity-hill.pdf", note: null },
  { id: "doc-303", member_id: "m-003", fy: FY, kind: "flights", label: "Flight booking summary", period: "Jan 2026 to Nov 2026", status: "verified", due_at: "2026-11-24", uploaded_at: "2026-11-21T09:30:00+05:30", verified_at: "2026-11-22T10:10:00+05:30", verified_by: "Nitin Dadhich", chases: 0, storage_path: "member/m-003/flights.pdf", note: null },
  { id: "doc-304", member_id: "m-003", fy: FY, kind: "aviation", label: "Jet fuel invoices, chartered flights", period: "2026", status: "verified", due_at: "2026-11-24", uploaded_at: "2026-11-22T16:00:00+05:30", verified_at: "2026-11-24T09:00:00+05:30", verified_by: "Nitin Dadhich", chases: 1, storage_path: "member/m-003/jet-fuel.pdf", note: null },
  { id: "doc-305", member_id: "m-003", fy: FY, kind: "event", label: "Wedding supplier invoices", period: "February 2026", status: "requested", due_at: "2026-12-05", uploaded_at: null, verified_at: null, verified_by: null, chases: 2, storage_path: null, note: "Guest travel and venue energy are being estimated until these arrive." },
  { id: "doc-306", member_id: "m-003", fy: FY, kind: "fuel", label: "Fuel receipts, cars", period: "Jan 2026 to Nov 2026", status: "verified", due_at: "2026-11-24", uploaded_at: "2026-11-23T18:40:00+05:30", verified_at: "2026-11-24T09:10:00+05:30", verified_by: "Nitin Dadhich", chases: 0, storage_path: "member/m-003/fuel.pdf", note: null },
  { id: "doc-401", member_id: "m-004", fy: FY, kind: "electricity", label: "Electricity bill, rented flat", period: "Apr 2026 to Nov 2026", status: "received", due_at: "2026-12-08", uploaded_at: "2026-12-08T19:00:00+05:30", verified_at: null, verified_by: null, chases: 0, storage_path: "member/m-004/electricity.pdf", note: null },
  { id: "doc-402", member_id: "m-004", fy: FY, kind: "ownership", label: "Proof of address", period: "2026", status: "not_available", due_at: "2026-12-08", uploaded_at: null, verified_at: null, verified_by: null, chases: 1, storage_path: null, note: "Rented flat, no ownership document. Recorded as a stated limitation." },
  { id: "doc-501", member_id: "m-005", fy: FY, kind: "electricity", label: "Electricity bill", period: "Apr 2026 to Nov 2026", status: "requested", due_at: "2026-12-22", uploaded_at: null, verified_at: null, verified_by: null, chases: 0, storage_path: null, note: null },
];

let lineSeq = 0;
function line(
  category: string,
  label: string,
  activity_value: number,
  activity_unit: string,
  factor_key: string,
  tco2e: number,
  data_class: "A" | "B" | "C" | "D",
  source_kind: "document" | "intake" | "manual",
  source_label: string,
  uncertainty_pct: number,
): LedgerLine {
  lineSeq += 1;
  return {
    id: `line-${lineSeq}`,
    ledger_id: "unset",
    category,
    label,
    activity_value,
    activity_unit,
    factor_key,
    tco2e,
    data_class,
    source_kind,
    source_ref: source_label,
    source_label,
    entered_by: "Nitin Dadhich",
    entered_on: "2026-12-03",
    uncertainty_pct,
    is_excluded: false,
  };
}

const LINES_003: LedgerLine[] = [
  line("Household energy", "Electricity, Delhi home", 38400, "kWh", "grid_in_2025_26", 25.92, "B", "document", "Electricity bill, Delhi home", 2),
  line("Household energy", "Electricity, hill house", 18200, "kWh", "grid_in_2025_26", 12.285, "B", "document", "Electricity bill, hill house", 2),
  line("Household energy", "Grid losses, both homes", 56600, "kWh", "t_and_d_2023_24", 8.179, "B", "manual", "Derived from the two bills", 4),
  line("Aviation", "Flights, business class", 56000, "passenger-km", "flight_business_longhaul", 24.002, "B", "document", "Flight booking summary", 6),
  line("Aviation", "Jet fuel, chartered flights", 9400, "litre", "jet_fuel_combustion", 40.481, "A", "document", "Jet fuel invoices", 3),
  line("Aviation", "Jet fuel, upstream", 9400, "litre", "jet_fuel_upstream", 4.965, "A", "manual", "Same invoices, well-to-tank factor", 3),
  line("Events", "February wedding", 75, "worksheet tonne", "event_worksheet", 75, "C", "manual", "Event worksheet, guest travel and venue", 25),
  line("Ground transport", "Petrol, cars", 3900, "litre", "petrol_combustion", 9.036, "B", "document", "Fuel receipts, cars", 5),
  line("Ground transport", "Electric car charging", 2714, "kWh", "grid_in_2025_26", 1.832, "B", "manual", "Home charging, from the Delhi bill", 3),
  line("Food", "Household food, survey default", 4, "person-year", "food_survey_default", 9.8, "D", "intake", "Intake answer F1", 30),
  line("Other", "Waste and water", 3.2, "entered tonne", "manual_estimate", 3.2, "C", "manual", "Entered by Nitin Dadhich", 20),
];

const LINES_001: LedgerLine[] = [
  line("Aviation", "Flights, business class", 283000, "passenger-km", "flight_business_longhaul", 121.294, "B", "document", "Flight booking summary", 6),
  line("Household energy", "Electricity, one home", 66400, "kWh", "grid_in_2025_26", 44.82, "B", "document", "Electricity bill", 2),
  line("Events", "November wedding", 62.3, "worksheet tonne", "event_worksheet", 62.3, "C", "manual", "Event worksheet", 25),
  line("Ground transport", "Petrol, cars", 8030, "litre", "petrol_combustion", 18.604, "B", "document", "Fuel receipts", 5),
  line("Food", "Household food, survey default", 4, "person-year", "food_survey_default", 9.8, "D", "intake", "Intake answer F1", 30),
  line("Other", "Waste and water", 4.5, "entered tonne", "manual_estimate", 4.5, "C", "manual", "Entered by Nitin Dadhich", 20),
];

const LINES_002: LedgerLine[] = [
  line("Aviation", "Flights, economy class", 226000, "passenger-km", "flight_economy_longhaul", 43.573, "B", "document", "Flight booking summary", 6),
  line("Household energy", "Electricity, one home", 46700, "kWh", "grid_in_2025_26", 31.523, "B", "document", "Electricity bill", 2),
  line("Events", "Launch party", 53, "worksheet tonne", "event_worksheet", 53, "C", "manual", "Event worksheet", 25),
  line("Ground transport", "Petrol, cars", 6130, "litre", "petrol_combustion", 14.202, "B", "document", "Fuel receipts", 5),
  line("Food", "Household food, survey default", 3, "person-year", "food_survey_default", 7.35, "D", "intake", "Intake answer F1", 30),
  line("Other", "Waste and water", 3.4, "entered tonne", "manual_estimate", 3.4, "C", "manual", "Entered by Nitin Dadhich", 20),
];

const ASSUMPTIONS_003: Assumption[] = [
  {
    id: "asm-301",
    ledger_id: "ledger-003-1",
    text: "The February wedding is counted in full in this year.",
    consequence: "If the event is spread across two years, this year falls by about 37.5 tonnes.",
    status: "confirmed",
    confirmed_at: "2026-12-07T10:12:00+05:30",
    confirmed_by: "Vikram Sethi",
  },
  {
    id: "asm-302",
    ledger_id: "ledger-003-1",
    text: "Both homes are occupied for all twelve months.",
    consequence: "If the hill house was empty for four months, household energy falls by about 2.4 tonnes.",
    status: "confirmed",
    confirmed_at: "2026-12-07T10:13:00+05:30",
    confirmed_by: "Vikram Sethi",
  },
  {
    id: "asm-303",
    ledger_id: "ledger-003-1",
    text: "Flights are counted as business class where the cabin was not recorded.",
    consequence: "Economy on the same sectors would lower aviation by about 12 tonnes.",
    status: "open",
    confirmed_at: null,
    confirmed_by: null,
  },
];

const ASSUMPTIONS_001: Assumption[] = [
  { id: "asm-101", ledger_id: "ledger-001-1", text: "The November wedding is counted in full in this year.", consequence: "Half of it in the following year would lower this year by about 31 tonnes.", status: "confirmed", confirmed_at: "2026-10-23T09:00:00+05:30", confirmed_by: "Rohan Shetty" },
  { id: "asm-102", ledger_id: "ledger-001-1", text: "Cabin class is as recorded on the booking summary.", consequence: "A lower cabin would reduce aviation.", status: "confirmed", confirmed_at: "2026-10-23T09:01:00+05:30", confirmed_by: "Rohan Shetty" },
];

const ASSUMPTIONS_002: Assumption[] = [
  { id: "asm-201", ledger_id: "ledger-002-1", text: "The launch party is counted in this year.", consequence: "If it belongs to next year, this year falls by about 53 tonnes.", status: "confirmed", confirmed_at: "2026-12-09T21:00:00+05:30", confirmed_by: "Meera Kapoor" },
  { id: "asm-202", ledger_id: "ledger-002-1", text: "One home, occupied all year.", consequence: "A second home would add household energy.", status: "confirmed", confirmed_at: "2026-12-09T21:01:00+05:30", confirmed_by: "Meera Kapoor" },
  { id: "asm-203", ledger_id: "ledger-002-1", text: "Cabin class as recorded.", consequence: "A higher cabin would raise aviation.", status: "confirmed", confirmed_at: "2026-12-09T21:02:00+05:30", confirmed_by: "Meera Kapoor" },
];

const EXCLUSIONS_003: Exclusion[] = [
  { id: "exc-301", ledger_id: "ledger-003-1", text: "The family business aircraft", reason: "Its fuel is reported in the company's own footprint. Counting it here would count the same litres twice." },
  { id: "exc-302", ledger_id: "ledger-003-1", text: "Meals outside the household", reason: "There is no document for restaurant and travel meals. The survey default covers groceries only." },
  { id: "exc-303", ledger_id: "ledger-003-1", text: "Staff commuting", reason: "Outside the boundary. The household's own travel is counted; employees' travel to work is not the household's." },
];

export const LEDGERS: Ledger[] = [
  {
    id: "ledger-001-1", member_id: "m-001", fy: FY, version: 1, status: "published",
    method_version: "PRAN Personal Footprint Method v1", factor_set: "DESNZ 2026, CEA v22",
    total_tco2e: 0, margin_tco2e: 0, credit_need_tco2e: 0,
    published_at: "2026-10-25T11:00:00+05:30", published_by: "Nitin Dadhich",
    prepared_by: "Nitin Dadhich", checked_by: "Nitin Dadhich", content_hash: "sha256:9c1e…4a2f",
    limitations: ["Restaurant and travel meals are not counted; the survey default covers groceries only."],
    lines: LINES_001, assumptions: ASSUMPTIONS_001, exclusions: EXCLUSIONS_003.map((e) => ({ ...e, id: `${e.id}-001`, ledger_id: "ledger-001-1" })),
  },
  {
    id: "ledger-002-1", member_id: "m-002", fy: FY, version: 1, status: "published",
    method_version: "PRAN Personal Footprint Method v1", factor_set: "DESNZ 2026, CEA v22",
    total_tco2e: 0, margin_tco2e: 0, credit_need_tco2e: 0,
    published_at: "2026-12-10T09:30:00+05:30", published_by: "Nitin Dadhich",
    prepared_by: "Nitin Dadhich", checked_by: "Nitin Dadhich", content_hash: "sha256:1b77…8e10",
    limitations: [],
    lines: LINES_002, assumptions: ASSUMPTIONS_002, exclusions: [],
  },
  {
    id: "ledger-003-1", member_id: "m-003", fy: FY, version: 1, status: "published",
    method_version: "PRAN Personal Footprint Method v1", factor_set: "DESNZ 2026, CEA v22",
    total_tco2e: 0, margin_tco2e: 0, credit_need_tco2e: 0,
    published_at: "2026-12-05T12:00:00+05:30", published_by: "Nitin Dadhich",
    prepared_by: "Nitin Dadhich", checked_by: "Nitin Dadhich", content_hash: "sha256:5f3a…c901",
    limitations: ["The wedding supplier invoices had not arrived when this version was published. Guest travel and venue energy are estimated from the interview and are class C."],
    lines: LINES_003, assumptions: ASSUMPTIONS_003, exclusions: EXCLUSIONS_003,
  },
];

export const TIMELINE: TimelineEvent[] = [
  { id: "tl-301", member_id: "m-003", at: "2026-11-13T16:40:00+05:30", kind: "payment", text: "Payment recorded by hand against the bank statement.", visible_to_member: true },
  { id: "tl-302", member_id: "m-003", at: "2026-11-14T09:10:00+05:30", kind: "member", text: "Membership opened. Number 003 issued.", visible_to_member: true },
  { id: "tl-303", member_id: "m-003", at: "2026-11-14T09:12:00+05:30", kind: "invite", text: "Invitation sent to the email on the request.", visible_to_member: true },
  { id: "tl-304", member_id: "m-003", at: "2026-11-18T19:22:00+05:30", kind: "intake", text: "Intake submitted.", visible_to_member: true },
  { id: "tl-305", member_id: "m-003", at: "2026-11-19T09:15:00+05:30", kind: "interview", text: "Interview held, 45 minutes. Intake approved.", visible_to_member: true },
  { id: "tl-306", member_id: "m-003", at: "2026-11-19T09:20:00+05:30", kind: "documents", text: "Six documents requested.", visible_to_member: true },
  { id: "tl-307", member_id: "m-003", at: "2026-11-20T11:00:00+05:30", kind: "documents", text: "Electricity bills received.", visible_to_member: true },
  { id: "tl-308", member_id: "m-003", at: "2026-11-22T10:00:00+05:30", kind: "documents", text: "Three documents checked and accepted.", visible_to_member: true },
  { id: "tl-309", member_id: "m-003", at: "2026-11-27T10:05:00+05:30", kind: "documents", text: "Documents step approved. The footprint step opened.", visible_to_member: true },
  { id: "tl-310", member_id: "m-003", at: "2026-12-05T12:00:00+05:30", kind: "ledger", text: "Footprint published, version 1: 214.7 tonnes. Three assumptions to confirm.", visible_to_member: true },
  { id: "tl-311", member_id: "m-003", at: "2026-12-07T10:12:00+05:30", kind: "ledger", text: "Two assumptions confirmed by the member.", visible_to_member: true },
  { id: "tl-312", member_id: "m-003", at: "2026-12-08T09:00:00+05:30", kind: "chase", text: "Second request for the wedding invoices.", visible_to_member: true },
  { id: "tl-313", member_id: "m-003", at: "2026-12-09T14:30:00+05:30", kind: "note", text: "Internal: the wedding figures will stay class C unless the invoices arrive.", visible_to_member: false },
];

export const POOL_NOTES: PoolNote[] = [
  {
    id: "note-1",
    fy: FY,
    quarter: "Q3 FY2026-27",
    published_at: "2026-12-10T10:00:00+05:30",
    text: "Three numbers, once a quarter: your credits needed, your theme, the pool so far. The pool is real; the retirement has not happened.",
  },
];

export const POOLS: Pool[] = [
  {
    fy: FY,
    status: "open",
    cut_off: "2027-03-01",
    total_tco2e: 0,
    reserve_inr: 0,
    members: [],
  },
];

export const CERTIFICATES: Certificate[] = [];

export const ACTIVITY: ActivityRow[] = [
  { id: "act-01", at: "2026-12-10T18:12:00+05:30", actor: "Ananya Iyer", member_no: 4, action: "Documents submitted", detail: "Awaiting your approval" },
  { id: "act-02", at: "2026-12-10T09:30:00+05:30", actor: "Nitin Dadhich", member_no: 2, action: "Footprint v1 published", detail: "Three assumptions sent to the member" },
  { id: "act-03", at: "2026-12-09T21:05:00+05:30", actor: "Meera Kapoor", member_no: 2, action: "Footprint submitted", detail: "All three assumptions confirmed" },
  { id: "act-04", at: "2026-12-09T17:45:00+05:30", actor: "Ishaan Verma", member_no: null, action: "Request received", detail: "Not yet decided" },
  { id: "act-05", at: "2026-12-08T09:00:00+05:30", actor: "Nitin Dadhich", member_no: 3, action: "Document chased, second time", detail: "Wedding supplier invoices" },
  { id: "act-06", at: "2026-12-07T10:13:00+05:30", actor: "Vikram Sethi", member_no: 3, action: "Assumption confirmed", detail: "Both homes occupied all twelve months" },
  { id: "act-07", at: "2026-12-06T09:02:00+05:30", actor: "Dev Anand Rao", member_no: null, action: "Request received", detail: "Confirmation email failed. Request is stored." },
  { id: "act-08", at: "2026-12-05T12:00:00+05:30", actor: "Nitin Dadhich", member_no: 3, action: "Footprint v1 published", detail: "214.7 tonnes, three assumptions" },
  { id: "act-09", at: "2026-12-03T09:45:00+05:30", actor: "Nitin Dadhich", member_no: 4, action: "Intake approved", detail: "Documents step opened" },
  { id: "act-10", at: "2026-11-28T10:00:00+05:30", actor: "Nitin Dadhich", member_no: 4, action: "Member created", detail: "Number 004 issued after payment" },
  { id: "act-11", at: "2026-11-27T10:05:00+05:30", actor: "Nitin Dadhich", member_no: 3, action: "Documents approved", detail: "Footprint step opened" },
  { id: "act-12", at: "2026-11-14T09:10:00+05:30", actor: "Nitin Dadhich", member_no: 3, action: "Member created", detail: "Number 003 issued after payment" },
];

/** WhatsApp text for the contact screen. No message is ever sent by the system. */
export const CONTACT_TEMPLATE = (name: string, no: string) =>
  `Hello ${name}, this is Nitin from PRAN. Your membership is open and your number is ${no}. Anything you need during the year comes to me on this number. If a question is about a document or a figure, say so and I will pick it up from the record.`;
