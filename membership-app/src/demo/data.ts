/**
 * Sample data for the demo build. None of it is real.
 *
 * Member 003 is a composite written to exercise the layout, the same one the
 * design document used: 214.7 tonnes, a February wedding, two homes. No such
 * member exists, and every demo page says so.
 */

export interface DemoLine {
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

export const DEMO = {
  staff: { id: "s-1", name: "Nitin Dadhich", email: "nitin@pranglobal.com", whatsapp: "917296815012", role: "owner" },
  me: {
    id: "m-003",
    member_no: 3,
    full_name: "Vikram Sethi",
    email: "vikram.sethi@example.com",
    phone: "+919800000003",
    city: "New Delhi",
    plan_code: "two" as const,
    status: "footprint",
    stage: "footprint" as const,
    joined_on: "2026-11-14",
    fy_pool: "FY2026-27",
    manager_id: "s-1",
    recognition: "private" as const,
    card_state: "engraved",
  },
  others: [
    { id: "m-002", member_no: 2, full_name: "Meera Kapoor", stage: "footprint" as const, submitted: "footprint" as const, total: 153.0 },
    { id: "m-004", member_no: 4, full_name: "Ananya Iyer", stage: "documents" as const, submitted: "documents" as const, total: null },
  ],
  approvals: [
    { from_stage: "intake" as const, to_stage: "documents" as const, approved_at: "2026-11-19T09:15:00+05:30" },
    { from_stage: "documents" as const, to_stage: "footprint" as const, approved_at: "2026-11-27T10:05:00+05:30" },
  ],
  submissions: [
    { stage: "intake" as const, submitted_at: "2026-11-18T19:22:00+05:30" },
    { stage: "documents" as const, submitted_at: "2026-11-26T15:45:00+05:30" },
  ],
  intake: [
    { question_code: "H1", section: "Household", prompt: "How many people live in the household?", value_text: "Four of us, plus my mother for part of the year.", data_class: "B" },
    { question_code: "H2", section: "Household", prompt: "How many homes do you keep?", value_text: "Two. Delhi all year, the hill house from April to June.", data_class: "B" },
    { question_code: "H3", section: "Household", prompt: "Roughly what is the monthly electricity bill in each home?", value_text: "Delhi is around 3,200 units a month in summer. The hill house much less.", data_class: "B" },
    { question_code: "T1", section: "Travel", prompt: "Roughly how many flights did you take?", value_text: "About forty. Delhi to London twice, Singapore three times.", data_class: "B" },
    { question_code: "T2", section: "Travel", prompt: "Was any travel on a private aircraft?", value_text: "Twice, on a friend's aircraft.", data_class: "A" },
    { question_code: "E1", section: "Events", prompt: "Was there a family event this year?", value_text: "My daughter's wedding in February. About four hundred guests.", data_class: "C" },
    { question_code: "F1", section: "Food", prompt: "Does the household eat meat, and how often?", value_text: "Three times a week.", data_class: "D" },
    { question_code: "R1", section: "Recognition", prompt: "Should your name sit beside your number?", value_text: "Number only. Not my name.", data_class: "B" },
  ],
  documents: [
    { id: "d-1", label: "Electricity bill, Delhi home", period: "Apr to Nov 2026", status: "verified" as const, due_at: "2026-11-24", chases: 0, note: null },
    { id: "d-2", label: "Electricity bill, hill house", period: "Apr to Nov 2026", status: "verified" as const, due_at: "2026-11-24", chases: 0, note: null },
    { id: "d-3", label: "Flight booking summary", period: "Jan to Nov 2026", status: "verified" as const, due_at: "2026-11-24", chases: 0, note: null },
    { id: "d-4", label: "Jet fuel invoices", period: "2026", status: "verified" as const, due_at: "2026-11-24", chases: 1, note: null },
    { id: "d-5", label: "Wedding supplier invoices", period: "February 2026", status: "requested" as const, due_at: "2026-12-05", chases: 2, note: "Guest travel is estimated until these arrive." },
    { id: "d-6", label: "Fuel receipts, cars", period: "Jan to Nov 2026", status: "verified" as const, due_at: "2026-11-24", chases: 0, note: null },
  ],
  ledger: {
    id: "L-003-1",
    version: 1,
    status: "published",
    method_version: "PRAN Personal Footprint Method v1",
    total_tco2e: 214.7,
    margin_tco2e: 9.6,
    credit_need_tco2e: 224.3,
    published_at: "2026-12-05T12:00:00+05:30",
    limitations: ["The wedding supplier invoices had not arrived when this version was published."],
    lines: [
      { id: "l-1", category: "Household energy", label: "Electricity, Delhi home", activity_value: 38400, activity_unit: "kWh", tco2e: 25.92, data_class: "B", source_kind: "document", manual_note: null },
      { id: "l-2", category: "Household energy", label: "Electricity, hill house", activity_value: 18200, activity_unit: "kWh", tco2e: 12.285, data_class: "B", source_kind: "document", manual_note: null },
      { id: "l-3", category: "Household energy", label: "Grid losses, both homes", activity_value: 56600, activity_unit: "kWh", tco2e: 8.179, data_class: "B", source_kind: "manual", manual_note: "Derived from the two bills" },
      { id: "l-4", category: "Aviation", label: "Flights, business class", activity_value: 56000, activity_unit: "passenger-km", tco2e: 24.002, data_class: "B", source_kind: "document", manual_note: null },
      { id: "l-5", category: "Aviation", label: "Jet fuel, chartered flights", activity_value: 9400, activity_unit: "litre", tco2e: 40.481, data_class: "A", source_kind: "document", manual_note: null },
      { id: "l-6", category: "Aviation", label: "Jet fuel, upstream", activity_value: 9400, activity_unit: "litre", tco2e: 4.965, data_class: "A", source_kind: "manual", manual_note: "Well-to-tank factor" },
      { id: "l-7", category: "Events", label: "February wedding", activity_value: 75, activity_unit: "worksheet tonne", tco2e: 75, data_class: "C", source_kind: "manual", manual_note: "Event worksheet" },
      { id: "l-8", category: "Ground transport", label: "Petrol, cars", activity_value: 3900, activity_unit: "litre", tco2e: 9.036, data_class: "B", source_kind: "document", manual_note: null },
      { id: "l-9", category: "Ground transport", label: "Electric car charging", activity_value: 2714, activity_unit: "kWh", tco2e: 1.832, data_class: "B", source_kind: "manual", manual_note: "Home charging" },
      { id: "l-10", category: "Food", label: "Household food, survey default", activity_value: 4, activity_unit: "person-year", tco2e: 9.8, data_class: "D", source_kind: "intake", manual_note: null },
      { id: "l-11", category: "Other", label: "Waste and water", activity_value: 3.2, activity_unit: "entered tonne", tco2e: 3.2, data_class: "C", source_kind: "manual", manual_note: "Entered by Nitin Dadhich" },
    ] as DemoLine[],
    assumptions: [
      { id: "a-1", text: "The February wedding is counted in full in this year.", consequence: "If it is spread across two years, this year falls by about 37.5 tonnes.", status: "confirmed" as const, confirmed_at: "2026-12-07T10:12:00+05:30" },
      { id: "a-2", text: "Both homes are occupied for all twelve months.", consequence: "If the hill house was empty for four months, household energy falls by about 2.4 tonnes.", status: "confirmed" as const, confirmed_at: "2026-12-07T10:13:00+05:30" },
      { id: "a-3", text: "Flights are counted as business class where the cabin was not recorded.", consequence: "Economy on the same sectors would lower aviation by about 12 tonnes.", status: "open" as const, confirmed_at: null },
    ],
    exclusions: [
      { id: "e-1", text: "The family business aircraft", reason: "Its fuel is reported in the company's own footprint. Counting it here would count the same litres twice." },
      { id: "e-2", text: "Meals outside the household", reason: "There is no document for restaurant meals; the survey default covers groceries only." },
      { id: "e-3", text: "Staff commuting", reason: "Outside the boundary. The household's own travel is counted, employees' travel to work is not." },
    ],
  },
  pool: { total: 430.0, note: "The pool so far: 430.0 tonnes. The retirement happens in March 2027." },
};
