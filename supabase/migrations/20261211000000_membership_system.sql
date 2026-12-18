-- PRAN Membership: schema v1
--
-- The system of record for the member account. Written to the design document
-- (PRAN membership system and product design, 11 December 2026, Part V).
--
-- Three things in here are not ordinary schema, and are the reason it exists:
--   1. a member's stage can only move when a staff approval row says so
--      (enforce_stage_gate), so a URL cannot take a member forward;
--   2. row-level security is on for every member-owned table, scoped by
--      member_id, so one member can never read another;
--   3. payment rows are append-only for everyone, including staff.
--
-- Nothing here is deployed. It runs against a Supabase project on 20 December.

create extension if not exists pgcrypto;

-- ─────────────────────────── people and money ───────────────────────────

create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  role text not null check (role in ('owner','staff')),
  whatsapp text,
  email text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists member_request (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  city text,
  plan_interest text not null default 'undecided' check (plan_interest in ('one','two','undecided')),
  contact_pref text not null default 'whatsapp' check (contact_pref in ('whatsapp','call','email')),
  invited_by text,
  note text,
  consent_at timestamptz not null,
  mail_state text not null default 'sent' check (mail_state in ('sent','failed')),
  decision text not null default 'pending' check (decision in ('pending','accepted','declined')),
  decided_by uuid references staff(id),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create sequence if not exists member_no_seq start 1;

create table if not exists member (
  id uuid primary key default gen_random_uuid(),
  member_no integer not null unique default nextval('member_no_seq'),
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  email text not null unique,
  phone text,
  city text,
  plan_code text not null check (plan_code in ('one','two')),
  status text not null default 'open'
    check (status in ('open','intake','documents','footprint','in_pool','certified','renewal')),
  -- The furthest stage a member has been approved into. Written only by
  -- approve_stage(); the trigger below refuses any other change.
  stage text not null default 'intake'
    check (stage in ('intake','documents','footprint','certificate')),
  joined_on date not null default current_date,
  fy_pool text not null,
  manager_id uuid references staff(id) not null,
  backup_manager_id uuid references staff(id),
  recognition text not null default 'private' check (recognition in ('private','public')),
  recognition_changed_at timestamptz not null default now(),
  card_state text not null default 'not_ordered'
    check (card_state in ('not_ordered','engraved','dispatched','delivered')),
  created_at timestamptz not null default now()
);
alter sequence member_no_seq owned by member.member_no;

create table if not exists member_delegate (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null check (role in ('pa','family_office')),
  perms jsonb not null default '{"intake":false,"documents":false,"ledger":false,"payment":false}'::jsonb,
  accepted_at timestamptz,
  revoked_at timestamptz
);

create table if not exists payment (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete restrict,
  kind text not null check (kind in ('joining','renewal','occasion','topup')),
  amount_inr numeric(14,2) not null check (amount_inr > 0),
  received_on date not null,
  reference text not null,
  method text not null check (method in ('neft','rtgs','upi','cheque')),
  reserve_portion numeric(14,2) not null default 0,
  fee_portion numeric(14,2) not null default 0,
  recorded_by uuid references staff(id) not null,
  reverses_payment_id uuid references payment(id),
  note text,
  created_at timestamptz not null default now(),
  constraint split_adds_up check (reserve_portion + fee_portion = amount_inr)
);

create table if not exists consent (
  id uuid primary key default gen_random_uuid(),
  subject_type text not null check (subject_type in ('request','member','delegate')),
  subject_id uuid not null,
  purpose text not null,
  notice_version text not null,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz
);

-- ─────────────────────────── the gate ───────────────────────────

create table if not exists stage_submission (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  stage text not null check (stage in ('intake','documents','footprint')),
  submitted_at timestamptz not null default now(),
  note text,
  unique (member_id, stage)
);

create table if not exists stage_approval (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  from_stage text not null check (from_stage in ('intake','documents','footprint')),
  to_stage text not null check (to_stage in ('documents','footprint','certificate')),
  approved_by uuid references staff(id) not null,
  approved_at timestamptz not null default now(),
  note text,
  unique (member_id, to_stage)
);

-- The rule, in the database. A member's stage may only move to the stage named
-- by a fresh approval row, and only if the member had submitted the stage they
-- were in. Skipping a stage is an exception, not a policy.
create or replace function enforce_stage_gate() returns trigger
language plpgsql as $$
declare
  last_approval stage_approval;
  order_index int;
  new_index int;
begin
  if new.stage = old.stage then
    return new;
  end if;

  select * into last_approval from stage_approval
   where member_id = new.id order by approved_at desc limit 1;

  if last_approval is null then
    raise exception 'stage cannot change without an approval row (member %)', new.id;
  end if;
  if last_approval.to_stage <> new.stage then
    raise exception 'stage % does not match the last approval (%)', new.stage, last_approval.to_stage;
  end if;

  order_index := array_position(array['intake','documents','footprint','certificate'], old.stage);
  new_index   := array_position(array['intake','documents','footprint','certificate'], new.stage);
  if new_index <> order_index + 1 then
    raise exception 'stages cannot be skipped: % to %', old.stage, new.stage;
  end if;

  if not exists (select 1 from stage_submission where member_id = new.id and stage = old.stage) then
    raise exception 'the member has not submitted % yet', old.stage;
  end if;

  return new;
end $$;

drop trigger if exists member_stage_gate on member;
create trigger member_stage_gate before update of stage on member
  for each row execute function enforce_stage_gate();

-- Approving is one transaction: the approval row and the stage move together.
create or replace function approve_stage(p_member uuid, p_to text, p_note text default null)
returns void language plpgsql security definer as $$
declare
  v_from text;
  v_staff uuid;
begin
  select id into v_staff from staff where user_id = auth.uid() and active;
  if v_staff is null then raise exception 'staff only'; end if;

  select stage into v_from from member where id = p_member for update;
  insert into stage_approval (member_id, from_stage, to_stage, approved_by, note)
    values (p_member, v_from, p_to, v_staff, p_note);
  update member set stage = p_to where id = p_member;
  insert into audit_log (actor, member_id, action, detail)
    values (v_staff, p_member, 'stage approved', v_from || ' -> ' || p_to);
end $$;

-- ─────────────────────────── intake, documents, ledger ───────────────────────────

create table if not exists intake (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  fy text not null,
  status text not null default 'draft' check (status in ('draft','submitted')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  version int not null default 1,
  unique (member_id, fy)
);

create table if not exists intake_answer (
  id uuid primary key default gen_random_uuid(),
  intake_id uuid not null references intake(id) on delete cascade,
  section text not null,
  question_code text not null,
  prompt text,
  value_text text,
  value_num numeric,
  unit text,
  data_class text not null check (data_class in ('A','B','C','D')),
  answered_by text check (answered_by in ('member','delegate')),
  answered_at timestamptz,
  unique (intake_id, question_code)
);

create table if not exists document (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  fy text not null,
  kind text not null,
  label text not null,
  period text,
  status text not null default 'requested'
    check (status in ('requested','received','verified','rejected','not_available')),
  due_at date,
  uploaded_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references staff(id),
  chases int not null default 0,
  storage_path text,
  note text
);

create table if not exists factor_set (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  published_on date not null default current_date
);

create table if not exists factor (
  id uuid primary key default gen_random_uuid(),
  factor_set_id uuid not null references factor_set(id) on delete cascade,
  key text not null,
  name text not null,
  value numeric not null,
  unit text not null,
  source text not null,
  edition text not null,
  valid_from date,
  unique (factor_set_id, key)
);

create table if not exists ledger (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  fy text not null,
  version int not null,
  status text not null default 'draft'
    check (status in ('draft','in_review','with_member','published','superseded')),
  method_version text not null,
  factor_set_id uuid references factor_set(id),
  total_tco2e numeric(12,3) not null default 0,
  margin_tco2e numeric(12,3) not null default 0,
  credit_need_tco2e numeric(12,3) not null default 0,
  published_at timestamptz,
  published_by uuid references staff(id),
  prepared_by uuid references staff(id),
  checked_by uuid references staff(id),
  supersedes_id uuid references ledger(id),
  content_hash text,
  limitations text[] not null default '{}',
  unique (member_id, fy, version)
);

create table if not exists ledger_line (
  id uuid primary key default gen_random_uuid(),
  ledger_id uuid not null references ledger(id) on delete cascade,
  category text not null,
  label text not null,
  activity_value numeric not null,
  activity_unit text not null,
  factor_id uuid references factor(id),
  factor_value numeric,
  factor_unit text,
  tco2e numeric(12,3) not null,
  data_class text not null check (data_class in ('A','B','C','D')),
  source_kind text not null check (source_kind in ('document','intake','manual')),
  source_intake_answer_id uuid references intake_answer(id),
  source_document_id uuid references document(id),
  manual_note text,
  is_excluded boolean not null default false,
  entered_by uuid references staff(id),
  entered_on date not null default current_date,
  uncertainty_pct numeric not null default 0,
  -- The constraint that matters: no line without provenance.
  constraint line_has_provenance check (
    source_intake_answer_id is not null
    or source_document_id is not null
    or (source_kind = 'manual' and manual_note is not null and entered_by is not null)
  )
);

create table if not exists assumption (
  id uuid primary key default gen_random_uuid(),
  ledger_id uuid not null references ledger(id) on delete cascade,
  text text not null,
  consequence text not null,
  status text not null default 'open' check (status in ('open','confirmed','corrected')),
  confirmed_at timestamptz,
  confirmed_by text
);

create table if not exists exclusion (
  id uuid primary key default gen_random_uuid(),
  ledger_id uuid not null references ledger(id) on delete cascade,
  text text not null,
  reason text not null
);

-- ─────────────────────────── the year ───────────────────────────

create table if not exists pool (
  id uuid primary key default gen_random_uuid(),
  fy text not null unique,
  status text not null default 'open' check (status in ('open','locked','purchased','retired','closed')),
  cut_off date not null,
  locked_at timestamptz,
  locked_by uuid references staff(id),
  total_tco2e numeric(14,3) not null default 0,
  reserve_inr numeric(14,2) not null default 0
);

create table if not exists pool_member (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references pool(id) on delete cascade,
  member_id uuid not null references member(id),
  -- A pointer, not a retyped number: the certificate reconciles to the
  -- published Ledger, never to a figure someone typed into the pool.
  ledger_id uuid not null references ledger(id),
  tco2e numeric(12,3) not null,
  theme text not null default 'balanced' check (theme in ('removals','community','balanced')),
  included_at timestamptz not null default now(),
  unique (pool_id, member_id)
);

create table if not exists quote (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references pool(id) on delete cascade,
  supplier text not null,
  project text not null,
  registry text,
  registry_project_id text,
  vintage int,
  ccp_label boolean not null default false,
  rating text,
  rating_agency text,
  price_usd_t numeric(12,2),
  volume_t numeric(12,3),
  gate jsonb not null default '{}'::jsonb,
  status text not null default 'offered' check (status in ('offered','passed','rejected'))
);

create table if not exists purchase (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references pool(id) on delete cascade,
  quote_id uuid references quote(id),
  contract_ref text,
  volume_t numeric(14,3) not null,
  amount_inr numeric(16,2),
  fx_rate numeric(10,4),
  paid_on date,
  invoice_document_id uuid references document(id)
);

create table if not exists retirement (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references pool(id) on delete cascade,
  purchase_id uuid references purchase(id),
  registry text not null,
  registry_retirement_id text not null,
  retired_on date not null,
  volume_t numeric(14,3) not null,
  serial_start text,
  serial_end text,
  evidence_document_id uuid references document(id),
  verified_at timestamptz,
  verified_by uuid references staff(id)
);

create table if not exists allocation (
  id uuid primary key default gen_random_uuid(),
  retirement_id uuid not null references retirement(id) on delete cascade,
  member_id uuid not null references member(id),
  tco2e numeric(12,3) not null,
  serial_start text,
  serial_end text,
  created_at timestamptz not null default now(),
  created_by uuid references staff(id)
);

create table if not exists certificate (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  fy text not null,
  version int not null default 1,
  allocation_id uuid references allocation(id),
  issued_at timestamptz,
  issued_by uuid references staff(id),
  pdf_path text,
  content_hash text,
  status text not null default 'draft' check (status in ('draft','issued','reissued','revoked')),
  unique (member_id, fy, version)
);

create table if not exists match_check (
  id uuid primary key default gen_random_uuid(),
  fy text not null,
  member_id uuid references member(id) on delete cascade,
  invoice_ok boolean not null default false,
  registry_ok boolean not null default false,
  allocation_ok boolean not null default false,
  verdict text not null default 'fail' check (verdict in ('pass','fail')),
  checked_at timestamptz not null default now(),
  checked_by uuid references staff(id),
  notes text
);

-- ─────────────────────────── the working record ───────────────────────────

create table if not exists timeline_event (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null,
  text text not null,
  visible_to_member boolean not null default true
);

create table if not exists pool_note (
  id uuid primary key default gen_random_uuid(),
  fy text not null,
  quarter text not null,
  published_at timestamptz not null default now(),
  text text not null
);

create table if not exists message_log (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references member(id) on delete cascade,
  channel text not null check (channel in ('whatsapp','email','call')),
  body text,
  sent_at timestamptz not null default now(),
  sent_by uuid references staff(id)
);

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  actor uuid references staff(id),
  member_id uuid references member(id) on delete set null,
  action text not null,
  detail text,
  before jsonb,
  after jsonb
);

create table if not exists register_entry (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  fy text not null,
  published boolean not null default false,
  published_at timestamptz
);

-- ─────────────────────────── payments are append-only ───────────────────────────

create or replace function refuse_payment_change() returns trigger
language plpgsql as $$
begin
  raise exception 'payments are append-only: record a reversing row instead';
end $$;

drop trigger if exists payment_no_update on payment;
create trigger payment_no_update before update or delete on payment
  for each row execute function refuse_payment_change();

-- ─────────────────────────── access ───────────────────────────

alter table member          enable row level security;
alter table member_delegate enable row level security;
alter table payment         enable row level security;
alter table intake          enable row level security;
alter table intake_answer   enable row level security;
alter table document        enable row level security;
alter table ledger          enable row level security;
alter table ledger_line     enable row level security;
alter table assumption      enable row level security;
alter table exclusion       enable row level security;
alter table stage_submission enable row level security;
alter table stage_approval  enable row level security;
alter table timeline_event  enable row level security;
alter table pool            enable row level security;
alter table pool_member     enable row level security;
alter table quote           enable row level security;
alter table purchase        enable row level security;
alter table retirement      enable row level security;
alter table allocation      enable row level security;
alter table certificate     enable row level security;
alter table pool_note       enable row level security;
alter table match_check     enable row level security;
alter table audit_log       enable row level security;
alter table message_log     enable row level security;
alter table register_entry  enable row level security;

create or replace function is_staff() returns boolean
language sql stable as $$
  select exists (select 1 from staff s where s.user_id = auth.uid() and s.active);
$$;

create or replace function my_member_ids() returns setof uuid
language sql stable as $$
  select id from member where user_id = auth.uid()
  union
  select member_id from member_delegate
   where user_id = auth.uid() and revoked_at is null;
$$;

-- staff read everything; writes go through server actions using the service
-- role, which is never in a browser.
create policy staff_read_member on member for select using (is_staff() or id in (select my_member_ids()));
create policy staff_read_stage on stage_approval for select using (is_staff() or member_id in (select my_member_ids()));
create policy staff_read_submission on stage_submission for select using (is_staff() or member_id in (select my_member_ids()));
create policy staff_read_payment on payment for select using (is_staff());
create policy staff_read_document on document for select using (is_staff() or member_id in (select my_member_ids()));

-- a member reads their own year, and only the published versions of it
create policy own_intake on intake for select using (member_id in (select my_member_ids()));
create policy own_answers on intake_answer for select using (
  intake_id in (select id from intake where member_id in (select my_member_ids()))
);
create policy own_ledger on ledger for select using (
  member_id in (select my_member_ids()) and status in ('published','superseded')
);
create policy own_lines on ledger_line for select using (
  ledger_id in (select id from ledger where member_id in (select my_member_ids()) and status in ('published','superseded'))
);
create policy own_assumptions on assumption for select using (
  ledger_id in (select id from ledger where member_id in (select my_member_ids()) and status = 'published')
);
create policy own_exclusions on exclusion for select using (
  ledger_id in (select id from ledger where member_id in (select my_member_ids()) and status = 'published')
);
create policy own_timeline on timeline_event for select using (
  member_id in (select my_member_ids()) and visible_to_member
);
create policy own_certificate on certificate for select using (
  member_id in (select my_member_ids()) and status in ('issued','reissued')
);
create policy own_allocation on allocation for select using (member_id in (select my_member_ids()));
create policy pool_notes_read on pool_note for select using (auth.uid() is not null);

-- a member never writes a number
create policy no_member_writes_line on ledger_line for insert with check (false);
create policy no_member_writes_ledger on ledger for insert with check (false);

-- the member's own writes: an answer, a confirmation, a submission
create policy member_writes_answer on intake_answer for update using (
  intake_id in (select id from intake where member_id in (select my_member_ids()) and status = 'draft')
);
create policy member_confirms_assumption on assumption for update using (
  ledger_id in (select id from ledger where member_id in (select my_member_ids()) and status = 'published')
) with check (status in ('confirmed','corrected'));
create policy member_submits on stage_submission for insert with check (
  member_id in (select my_member_ids()) and stage = (select stage from member where id = stage_submission.member_id)
);

-- storage: one private bucket, one folder per member, fifteen minute links
insert into storage.buckets (id, name, public) values ('membership', 'membership', false)
  on conflict (id) do nothing;
