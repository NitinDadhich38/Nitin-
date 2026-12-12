-- Method calculator version stamp and factor-key uniqueness used by admin drafts.
-- Apply after the membership, static-access, and request/intake migrations.
alter table ledger add column if not exists factor_set text not null default 'legacy factor set';
alter table ledger add column if not exists period_start date;
alter table ledger add column if not exists period_end date;
alter table ledger_line add column if not exists reperformed boolean not null default false;

-- A provisional estimate is visible to its member for a readback before final
-- publication. Members can confirm assumptions only during that readback.
drop policy if exists ledger_read on ledger;
create policy ledger_read on ledger for select using (
  is_staff() or (member_id in (select my_member_ids()) and status in ('with_member','published','superseded'))
);
drop policy if exists line_read on ledger_line;
create policy line_read on ledger_line for select using (
  is_staff() or ledger_id in (
    select id from ledger where member_id in (select my_member_ids()) and status in ('with_member','published','superseded')
  )
);
drop policy if exists assumption_read on assumption;
create policy assumption_read on assumption for select using (
  is_staff() or ledger_id in (
    select id from ledger where member_id in (select my_member_ids()) and status in ('with_member','published')
  )
);
drop policy if exists member_confirms_assumption on assumption;
create policy member_confirms_assumption on assumption for update using (
  ledger_id in (
    select id from ledger where member_id in (select my_member_ids()) and status = 'with_member'
  )
) with check (status in ('confirmed','corrected'));
drop policy if exists exclusion_read on exclusion;
create policy exclusion_read on exclusion for select using (
  is_staff() or ledger_id in (
    select id from ledger where member_id in (select my_member_ids()) and status in ('with_member','published','superseded')
  )
);

-- Allow a member to attach only a private, correctly scoped upload to a document
-- PRAN requested. Other document fields remain staff-controlled.
create or replace function guard_document_member_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_staff() then return new; end if;
  if new.member_id is distinct from old.member_id
     or new.kind is distinct from old.kind
     or new.label is distinct from old.label
     or new.period is distinct from old.period
     or new.due_at is distinct from old.due_at
     or new.verified_at is distinct from old.verified_at
     or new.verified_by is distinct from old.verified_by then
    raise exception 'members cannot change document request details';
  end if;
  if new.status = 'received'
     and old.status in ('requested','rejected','received')
     and new.storage_path like ('member/' || old.member_id::text || '/%')
     and new.uploaded_at is not null
     and (new.note is not distinct from old.note or (old.status = 'rejected' and new.note is null))
     and new.chases = old.chases then
    return new;
  end if;
  if new.status = 'not_available' and new.storage_path is not distinct from old.storage_path then
    return new;
  end if;
  raise exception 'members may only upload a requested file or mark it unavailable';
end $$;

-- The app server has already authenticated an active staff user before calling
-- this SECURITY DEFINER function with that staff row id. The service key is
-- server-only. Final publication happens atomically with the last stage move.
create or replace function guard_stage_approval_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from staff where id = new.approved_by and active) then
    raise exception 'an active staff record must be the approver';
  end if;
  return new;
end $$;
revoke all on function approve_stage(uuid, text, text) from public, anon, authenticated;
drop function if exists approve_stage(uuid, text, text);
create function approve_stage(p_member uuid, p_to text, p_note text, p_staff uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_from text;
begin
  if not exists (select 1 from staff where id = p_staff and active) then
    raise exception 'active staff row required';
  end if;
  select stage into v_from from member where id = p_member for update;
  if v_from is null then raise exception 'no such member'; end if;
  if p_to = 'certificate' and v_from = 'footprint' then
    update ledger set status = 'published', published_at = now(), published_by = p_staff
      where member_id = p_member and status = 'with_member';
    if not found then raise exception 'member estimate has not been sent for readback'; end if;
  end if;
  insert into stage_approval (member_id, from_stage, to_stage, approved_by, note)
    values (p_member, v_from, p_to, p_staff, p_note);
  update member set stage = p_to where id = p_member;
  insert into timeline_event (member_id, kind, text, visible_to_member)
    values (p_member, 'approval', 'PRAN approved the previous step. The next step is open.', true);
  insert into audit_log (actor, member_id, action, detail)
    values (p_staff, p_member, 'stage approved', v_from || ' -> ' || p_to);
end $$;
revoke all on function approve_stage(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function approve_stage(uuid, text, text, uuid) to service_role;

-- Preserve existing published records and their historic totals. The new
-- calculator creates drafts only; published ledgers remain versioned records.
