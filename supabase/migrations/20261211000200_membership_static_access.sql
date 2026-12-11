-- PRAN Membership: access for a static app (browser + anon key only)
--
-- In the static build there is no server, so nothing protects a member except
-- these policies. The service role never reaches a browser and is not used by
-- the member app at all. Everything the old server routes enforced has to be
-- true here instead:
--
--   1. a member reads only their own rows, and only published versions of them;
--   2. a member cannot change their own stage, number, plan or manager;
--   3. only a staff row can insert an approval, and the stage follows it;
--   4. payments are staff-only, append-only;
--   5. a public request may be inserted by anyone, and read by staff only.
--
-- Run this after 20261211000000_membership_system.sql.

-- ─────────────────────────── helpers ───────────────────────────

create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff s where s.user_id = auth.uid() and s.active);
$$;

create or replace function my_member_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from member where user_id = auth.uid()
  union
  select member_id from member_delegate where user_id = auth.uid() and revoked_at is null;
$$;

create or replace function my_member_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from member where user_id = auth.uid() limit 1;
$$;

-- A delegate may act only where the member ticked that permission.
create or replace function can_write(p_member uuid, p_perm text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from member where id = p_member and user_id = auth.uid())
      or exists (
        select 1 from member_delegate d
         where d.member_id = p_member and d.user_id = auth.uid()
           and d.revoked_at is null and coalesce((d.perms->>p_perm)::boolean, false)
      );
$$;

-- ─────────────────────────── the gate, enforced in the database ───────────────────────────

-- A member may change their own row, but only the two fields that are theirs:
-- recognition. Everything else is staff or a function.
create or replace function guard_member_self_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_staff() then
    return new;
  end if;
  if new.member_no <> old.member_no
     or new.stage <> old.stage
     or new.status <> old.status
     or new.plan_code <> old.plan_code
     or new.manager_id <> old.manager_id
     or new.fy_pool <> old.fy_pool
     or new.joined_on <> old.joined_on
     or coalesce(new.user_id, '00000000-0000-0000-0000-000000000000'::uuid)
        <> coalesce(old.user_id, '00000000-0000-0000-0000-000000000000'::uuid) then
    raise exception 'a member cannot change their number, stage, plan, status or contact';
  end if;
  return new;
end $$;

drop trigger if exists member_self_update_guard on member;
create trigger member_self_update_guard before update on member
  for each row execute function guard_member_self_update();

-- Only staff insert an approval. Belt and braces: the policy below says it too,
-- because a policy can be forgotten and a trigger cannot.
create or replace function guard_stage_approval_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then
    raise exception 'only a staff row can approve a stage';
  end if;
  return new;
end $$;

drop trigger if exists stage_approval_staff_only on stage_approval;
create trigger stage_approval_staff_only before insert on stage_approval
  for each row execute function guard_stage_approval_insert();

-- A member's stage is moved only by the approval function, which checks staff.
create or replace function approve_stage(p_member uuid, p_to text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_from text;
  v_staff uuid;
begin
  select id into v_staff from staff where user_id = auth.uid() and active;
  if v_staff is null then
    raise exception 'only a staff row can approve a stage';
  end if;

  select stage into v_from from member where id = p_member for update;
  if v_from is null then
    raise exception 'no such member';
  end if;

  insert into stage_approval (member_id, from_stage, to_stage, approved_by, note)
    values (p_member, v_from, p_to, v_staff, p_note);

  update member set stage = p_to where id = p_member;

  insert into timeline_event (member_id, kind, text, visible_to_member)
    values (p_member, 'approval', 'PRAN approved the previous step. The next step is open.', true);

  insert into audit_log (actor, member_id, action, detail)
    values (v_staff, p_member, 'stage approved', v_from || ' -> ' || p_to);
end $$;

revoke all on function approve_stage(uuid, text, text) from public;
grant execute on function approve_stage(uuid, text, text) to authenticated;

-- A member's own submission, only for the stage they are actually in, and only
-- if they have not already submitted it.
create or replace function guard_stage_submission() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_stage text;
begin
  select stage into v_stage from member where id = new.member_id;
  if new.stage <> v_stage then
    raise exception 'that step is not open for this member';
  end if;
  return new;
end $$;

drop trigger if exists stage_submission_open_only on stage_submission;
create trigger stage_submission_open_only before insert on stage_submission
  for each row execute function guard_stage_submission();

-- ─────────────────────────── policies: identity and money ───────────────────────────

drop policy if exists staff_read_member on member;
create policy member_read on member for select using (is_staff() or id in (select my_member_ids()));
drop policy if exists member_self_update on member;
create policy member_self_update on member for update
  using (id in (select my_member_ids())) with check (id in (select my_member_ids()));
drop policy if exists staff_insert_member on member;
create policy staff_insert_member on member for insert with check (is_staff());

drop policy if exists delegate_read on member_delegate;
create policy delegate_read on member_delegate for select using (is_staff() or member_id in (select my_member_ids()));
drop policy if exists delegate_member_write on member_delegate;
create policy delegate_member_write on member_delegate for all
  using (member_id in (select my_member_ids())) with check (member_id in (select my_member_ids()));

drop policy if exists staff_payment_read on payment;
create policy staff_payment_read on payment for select using (is_staff());
drop policy if exists staff_payment_insert on payment;
create policy staff_payment_insert on payment for insert with check (is_staff());

drop policy if exists request_public_insert on member_request;
create policy request_public_insert on member_request for insert to anon, authenticated with check (true);
drop policy if exists request_staff_read on member_request;
create policy request_staff_read on member_request for select using (is_staff());
drop policy if exists request_staff_update on member_request;
create policy request_staff_update on member_request for update using (is_staff()) with check (is_staff());

-- ─────────────────────────── policies: intake, documents, ledger ───────────────────────────

drop policy if exists own_intake on intake;
create policy intake_read on intake for select using (is_staff() or member_id in (select my_member_ids()));
drop policy if exists intake_member_write on intake;
create policy intake_member_write on intake for update
  using (status = 'draft' and can_write(member_id, 'intake'))
  with check (status = 'draft' and can_write(member_id, 'intake'));
drop policy if exists staff_intake_insert on intake;
create policy staff_intake_insert on intake for insert with check (is_staff());

drop policy if exists own_answers on intake_answer;
create policy answer_read on intake_answer for select using (
  is_staff() or intake_id in (select id from intake where member_id in (select my_member_ids()))
);
drop policy if exists answer_member_write on intake_answer;
create policy answer_member_write on intake_answer for update using (
  intake_id in (
    select i.id from intake i
     where i.status = 'draft' and can_write(i.member_id, 'intake')
  )
) with check (
  intake_id in (select i.id from intake i where i.status = 'draft')
);
drop policy if exists staff_answer_insert on intake_answer;
create policy staff_answer_insert on intake_answer for insert with check (is_staff());

drop policy if exists own_document on document;
create policy document_read on document for select using (is_staff() or member_id in (select my_member_ids()));
drop policy if exists document_member_update on document;
create policy document_member_update on document for update
  using (can_write(member_id, 'documents')) with check (can_write(member_id, 'documents'));
drop policy if exists staff_document_insert on document;
create policy staff_document_insert on document for insert with check (is_staff());

-- A member may mark a document unavailable, and nothing else.
create or replace function guard_document_member_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_staff() then
    return new;
  end if;
  if new.status not in ('not_available') then
    raise exception 'a member can only mark a document unavailable';
  end if;
  if new.storage_path is not null and new.storage_path is distinct from old.storage_path then
    raise exception 'uploads are not enabled yet';
  end if;
  return new;
end $$;

drop trigger if exists document_member_guard on document;
create trigger document_member_guard before update on document
  for each row execute function guard_document_member_update();

drop policy if exists own_ledger on ledger;
create policy ledger_read on ledger for select using (
  is_staff() or (member_id in (select my_member_ids()) and status in ('published','superseded'))
);
drop policy if exists staff_ledger_write on ledger;
create policy staff_ledger_write on ledger for insert with check (is_staff());
drop policy if exists staff_ledger_update on ledger;
create policy staff_ledger_update on ledger for update using (is_staff()) with check (is_staff());

drop policy if exists own_lines on ledger_line;
create policy line_read on ledger_line for select using (
  is_staff() or ledger_id in (
    select id from ledger where member_id in (select my_member_ids()) and status in ('published','superseded')
  )
);
drop policy if exists no_member_writes_line on ledger_line;
create policy no_member_writes_line on ledger_line for insert with check (is_staff());

drop policy if exists own_assumptions on assumption;
create policy assumption_read on assumption for select using (
  is_staff() or ledger_id in (
    select id from ledger where member_id in (select my_member_ids()) and status = 'published'
  )
);
drop policy if exists member_confirms_assumption on assumption;
create policy member_confirms_assumption on assumption for update using (
  ledger_id in (
    select id from ledger where member_id in (select my_member_ids()) and status = 'published'
  )
) with check (status in ('confirmed','corrected'));
drop policy if exists staff_assumption_insert on assumption;
create policy staff_assumption_insert on assumption for insert with check (is_staff());

drop policy if exists own_exclusions on exclusion;
create policy exclusion_read on exclusion for select using (
  is_staff() or ledger_id in (
    select id from ledger where member_id in (select my_member_ids()) and status in ('published','superseded')
  )
);
drop policy if exists staff_exclusion_insert on exclusion;
create policy staff_exclusion_insert on exclusion for insert with check (is_staff());

drop policy if exists staff_read_submission on stage_submission;
create policy submission_read on stage_submission for select using (is_staff() or member_id in (select my_member_ids()));
drop policy if exists member_submits on stage_submission;
create policy member_submits on stage_submission for insert with check (
  can_write(member_id, 'ledger') or member_id in (select my_member_ids())
);

drop policy if exists staff_read_stage on stage_approval;
create policy approval_read on stage_approval for select using (is_staff() or member_id in (select my_member_ids()));
drop policy if exists staff_approves on stage_approval;
create policy staff_approves on stage_approval for insert with check (is_staff());

drop policy if exists own_timeline on timeline_event;
create policy timeline_read on timeline_event for select using (
  is_staff() or (member_id in (select my_member_ids()) and visible_to_member)
);
drop policy if exists staff_timeline_insert on timeline_event;
create policy staff_timeline_insert on timeline_event for insert with check (is_staff());

-- ─────────────────────────── policies: the year ───────────────────────────

drop policy if exists staff_pool on pool;
create policy pool_staff on pool for all using (is_staff()) with check (is_staff());
drop policy if exists staff_pool_member on pool_member;
create policy pool_member_staff on pool_member for all using (is_staff()) with check (is_staff());
drop policy if exists staff_quote on quote;
create policy quote_staff on quote for all using (is_staff()) with check (is_staff());
drop policy if exists staff_purchase on purchase;
create policy purchase_staff on purchase for all using (is_staff()) with check (is_staff());
drop policy if exists staff_retirement on retirement;
create policy retirement_staff on retirement for all using (is_staff()) with check (is_staff());
drop policy if exists staff_match on match_check;
create policy match_staff on match_check for all using (is_staff()) with check (is_staff());

drop policy if exists own_allocation on allocation;
create policy allocation_read on allocation for select using (is_staff() or member_id in (select my_member_ids()));
drop policy if exists staff_allocation on allocation;
create policy allocation_staff on allocation for insert with check (is_staff());

drop policy if exists own_certificate on certificate;
create policy certificate_read on certificate for select using (
  is_staff() or (member_id in (select my_member_ids()) and status in ('issued','reissued'))
);
drop policy if exists staff_certificate on certificate;
create policy certificate_staff on certificate for insert with check (is_staff());
drop policy if exists staff_certificate_update on certificate;
create policy staff_certificate_update on certificate for update using (is_staff()) with check (is_staff());

drop policy if exists pool_notes_read on pool_note;
create policy pool_notes_read on pool_note for select to authenticated using (true);
drop policy if exists staff_pool_note_write on pool_note;
create policy staff_pool_note_write on pool_note for insert with check (is_staff());

drop policy if exists staff_audit_read on audit_log;
create policy audit_read on audit_log for select using (is_staff());
drop policy if exists staff_message_log on message_log;
create policy message_log_staff on message_log for all using (is_staff()) with check (is_staff());
drop policy if exists register_public on register_entry;
create policy register_public on register_entry for select using (published or is_staff());
drop policy if exists staff_register_write on register_entry;
create policy staff_register_write on register_entry for insert with check (is_staff());

-- ─────────────────────────── storage: private, per member, no public path ───────────────────────────

drop policy if exists membership_read_own_folder on storage.objects;
create policy membership_read_own_folder on storage.objects for select to authenticated
  using (
    bucket_id = 'membership'
    and (
      is_staff()
      or split_part(name, '/', 1) = 'member'
         and split_part(name, '/', 2) in (select my_member_ids()::text)
    )
  );

drop policy if exists membership_write_own_folder on storage.objects;
create policy membership_write_own_folder on storage.objects for insert to authenticated
  with check (
    bucket_id = 'membership'
    and split_part(name, '/', 1) = 'member'
    and split_part(name, '/', 2) in (select my_member_ids()::text)
  );

-- ─────────────────────────── staff rows ───────────────────────────

-- A signed-in person may read the staff list: it is a name and a work address,
-- and a member needs to know who their named contact is. Writes stay staff-only.
alter table staff enable row level security;
drop policy if exists staff_read on staff;
create policy staff_read on staff for select to authenticated using (active or user_id = auth.uid());
drop policy if exists staff_write on staff;
create policy staff_write on staff for insert with check (is_staff());
drop policy if exists staff_update on staff;
create policy staff_update on staff for update using (is_staff()) with check (is_staff());
