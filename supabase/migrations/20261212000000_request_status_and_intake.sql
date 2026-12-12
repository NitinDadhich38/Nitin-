-- PRAN Membership: request status lookup & coordination message log
-- Apply after 20261211000200_membership_static_access.sql.

alter table member_request
  add column if not exists status_token uuid not null default gen_random_uuid() unique,
  add column if not exists decision_note text;

alter table message_log
  add column if not exists request_id uuid references member_request(id) on delete cascade,
  add column if not exists subject text;

-- Public status check: requires the unguessable status_token issued at submission.
-- Never reveals other requesters, internal decision notes, or member records.
create or replace function get_request_status(p_token uuid)
returns table (
  id uuid,
  name text,
  plan_interest text,
  contact_pref text,
  has_referral boolean,
  decision text,
  decided_at timestamptz,
  created_at timestamptz,
  member_opened boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    r.name,
    r.plan_interest,
    r.contact_pref,
    (r.invited_by is not null and btrim(r.invited_by) <> '') as has_referral,
    r.decision,
    r.decided_at,
    r.created_at,
    exists (
      select 1 from member m where lower(m.email) = lower(r.email)
    ) as member_opened
  from member_request r
  where r.status_token = p_token
  limit 1;
$$;

revoke all on function get_request_status(uuid) from public;
grant execute on function get_request_status(uuid) to anon, authenticated;
