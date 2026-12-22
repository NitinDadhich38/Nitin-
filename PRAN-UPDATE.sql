-- PRAN production delta. Apply once after 20261218000000.
begin;
-- 20261222000000_community_and_mail.sql
create table public.social_profile (
 member_id uuid primary key references public.member(id),
 handle text unique not null check (handle ~ '^[a-z0-9_]{3,30}$'),
 display_name text not null check (length(display_name) between 1 and 60),
 bio text not null default '' check(length(bio)<=180),
 city text not null default '' check(length(city)<=60),
 avatar text check(length(avatar)<=90000 and avatar like 'data:image/jpeg;base64,%'),
 visibility text not null default 'private' check(visibility in ('private','community','public')),
 hidden boolean not null default false,
 updated_at timestamptz not null default now()
);
create table public.social_follow (
 follower uuid references public.member(id), target uuid references public.social_profile(member_id),
 primary key(follower,target), check(follower<>target)
);
create index social_follow_target on public.social_follow(target);
create table public.contact_enquiries (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 name text not null, email text not null, phone text, company text, interest text, message text not null,
 handled_by uuid references public.staff(id)
);
create table public.mail_log (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 recipient text not null, subject text not null, payload jsonb, provider_id text,
 state text not null default 'sending' check(state in ('sending','failed','accepted','unknown')),
 attempts integer not null default 1, last_attempt timestamptz not null default now()
);
create index mail_by_time on public.mail_log(created_at desc);
alter table public.social_profile enable row level security;
alter table public.social_follow enable row level security;
alter table public.contact_enquiries enable row level security;
alter table public.mail_log enable row level security;
revoke all on public.social_profile,public.social_follow,public.contact_enquiries,public.mail_log from public,anon,authenticated;
grant select,insert,update,delete on public.social_profile,public.social_follow,public.contact_enquiries,public.mail_log to service_role;

-- The only report projection used for sharing. Never include source rows or free-form notes.
create view public.emission_summary with (security_invoker=true) as
select l.member_id,l.fy,l.version,l.method_version,l.period_start,l.period_end,l.published_at,
 l.total_tco2e as total,l.margin_tco2e as margin,
 (select jsonb_object_agg(c.category,c.amount) from
 (select case when lower(category) in ('energy','electricity','household','home','food','travel','transport','transportation','flights','aviation','fuel','waste','purchases','consumption','water','hotels','mobility','housing','goods','services') then lower(category) else 'other' end as category,
 sum(tco2e) as amount from public.ledger_line where ledger_id=l.id and not is_excluded group by 1) c) as categories,
 (select coalesce(sum(a.tco2e),0) from public.allocation a join public.retirement r on r.id=a.retirement_id
 where a.member_id=l.member_id and r.verified_at is not null and exists
 (select 1 from public.certificate cert where cert.allocation_id=a.id and cert.member_id=l.member_id and cert.fy=l.fy and cert.status in ('issued','reissued'))) as retired
from public.ledger l where l.status='published' and l.published_at is not null;
revoke all on public.emission_summary from public,anon,authenticated;
grant select on public.emission_summary to service_role;

create function public.member_directory(viewer uuid, requested text default null)
returns table(handle text,display_name text,bio text,city text,avatar text,visibility text,followers bigint,following bigint,followed boolean,own boolean,reports jsonb)
language sql stable security invoker set search_path=public as $$
 select p.handle,p.display_name,p.bio,p.city,case when requested is not null then p.avatar end,p.visibility,
 (select count(*) from social_follow f where f.target=p.member_id),
 (select count(*) from social_follow f join social_profile q on q.member_id=f.target where f.follower=p.member_id and not q.hidden and q.visibility<>'private'),
 exists(select 1 from social_follow f where f.target=p.member_id and f.follower=viewer),
 coalesce(viewer=p.member_id,false),
 coalesce((select jsonb_agg(to_jsonb(s)-'member_id' order by period_end desc nulls last,published_at desc)
 from (select distinct on (fy) * from emission_summary where member_id=p.member_id order by fy,version desc) s),'[]'::jsonb)
 from social_profile p where not p.hidden and (p.visibility='public' or (viewer is not null and p.visibility='community'))
 and (requested is null or p.handle=requested) order by p.handle
$$;
revoke all on function public.member_directory(uuid,text) from public,anon,authenticated;
grant execute on function public.member_directory(uuid,text) to service_role;
notify pgrst,'reload schema';
-- 20261222000100_atomic_worksheet.sql
create function public.save_worksheet(p_ledger uuid,p_staff uuid,p_lines jsonb,p_values jsonb)
returns void language plpgsql security invoker set search_path=public as $$
begin
 if not exists(select 1 from staff where id=p_staff and active) then raise exception 'Active staff required'; end if;
 perform 1 from ledger where id=p_ledger and status in ('draft','in_review') for update;
 if not found then raise exception 'This worksheet can no longer be edited'; end if;
 if p_lines is null or jsonb_array_length(p_lines) not between 1 and 100 then raise exception 'Invalid worksheet'; end if;
 delete from ledger_line where ledger_id=p_ledger;
 insert into ledger_line(ledger_id,category,label,activity_value,activity_unit,factor_id,factor_value,factor_unit,tco2e,data_class,source_kind,manual_note,entered_by,uncertainty_pct,is_excluded,reperformed)
 select p_ledger,x.category,x.label,x.activity_value,x.activity_unit,x.factor_id,x.factor_value,x.factor_unit,x.tco2e,x.data_class,'manual',x.manual_note,p_staff,x.uncertainty_pct,x.is_excluded,x.reperformed
 from jsonb_populate_recordset(null::ledger_line,p_lines) x;
 update ledger set checked_by=null,status='draft',prepared_by=p_staff,
 factor_set_id=(p_values->>'factor_set_id')::uuid,method_version=p_values->>'method_version',factor_set=p_values->>'factor_set',
 total_tco2e=(p_values->>'total_tco2e')::numeric,margin_tco2e=(p_values->>'margin_tco2e')::numeric,credit_need_tco2e=(p_values->>'credit_need_tco2e')::numeric,
 period_start=(p_values->>'period_start')::date,period_end=(p_values->>'period_end')::date
 where id=p_ledger;
end $$;
revoke all on function public.save_worksheet(uuid,uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.save_worksheet(uuid,uuid,jsonb,jsonb) to service_role;
notify pgrst,'reload schema';
-- 20261222000200_operations.sql
create view public.operations_summary with (security_invoker=true) as
select (select count(*) from member_request) applications,
(select count(*) from member_request where decision='pending') pending,
(select count(*) from member_request r where decision='accepted' and not exists(select 1 from member m where m.request_id=r.id)) awaiting,
(select count(*) from member) members,
(select coalesce(sum(amount_inr),0) from payment) received,
(select count(*) from contact_enquiries where handled_by is null) enquiries,
(select count(*) from ledger where status='published') reports,
(select count(*) from mail_log where state in ('failed','unknown')) failed,
(select count(*) from ledger where status in ('draft','in_review') and checked_by is null) review;
revoke all on public.operations_summary from public,anon,authenticated;
grant select on public.operations_summary to service_role;
notify pgrst,'reload schema';
-- 20261222000300_document_history.sql
-- Keep the old private object and its pointer when a replacement is submitted.
create table public.document_version (
 id uuid primary key default gen_random_uuid(),
 document_id uuid not null references public.document(id),
 member_id uuid not null references public.member(id),
 storage_path text not null, archived_at timestamptz not null default now(),
 unique(document_id,storage_path)
);
alter table public.document_version enable row level security;
revoke all on public.document_version from public,anon,authenticated;
grant select,insert on public.document_version to service_role;
create function public.keep_prior_document() returns trigger language plpgsql security invoker set search_path=public as $$
begin
 if old.storage_path is not null and old.storage_path is distinct from new.storage_path then
  insert into document_version(document_id,member_id,storage_path) values(old.id,old.member_id,old.storage_path)
  on conflict do nothing;
 end if;
 return new;
end $$;
create trigger keep_prior_document before update of storage_path on public.document for each row execute function public.keep_prior_document();
notify pgrst,'reload schema';
-- 20261222000400_certificate_issue.sql
create view public.certificate_candidates with (security_invoker=true) as
select a.id,a.member_id,p.fy,a.tco2e,r.registry,r.registry_retirement_id,r.retired_on,a.serial_start,a.serial_end
from allocation a join retirement r on r.id=a.retirement_id join pool p on p.id=r.pool_id
join purchase b on b.id=r.purchase_id and b.pool_id=p.id
join pool_member pm on pm.pool_id=p.id and pm.member_id=a.member_id
join ledger l on l.id=pm.ledger_id and l.member_id=a.member_id and l.fy=p.fy and l.status='published'
join member m on m.id=a.member_id and m.stage='certificate'
join lateral (select * from match_check mc where mc.fy=p.fy and mc.member_id=a.member_id order by mc.checked_at desc limit 1) v on true
where p.status in ('retired','closed') and r.verified_at is not null and r.verified_by is not null
and r.retired_on<=current_date and b.invoice_document_id is not null and r.evidence_document_id is not null
and v.invoice_ok and v.registry_ok and v.allocation_ok and v.verdict='pass' and v.checked_by is not null and v.checked_at>=r.verified_at
and b.volume_t=(select sum(volume_t) from retirement where purchase_id=b.id)
and r.volume_t=(select sum(tco2e) from allocation where retirement_id=r.id)
and a.tco2e>0 and a.tco2e=pm.tco2e and a.serial_start is not null and a.serial_end is not null
and not exists(select 1 from certificate c where c.member_id=m.id and c.fy=p.fy);
revoke all on public.certificate_candidates from public,anon,authenticated;
grant select on public.certificate_candidates to service_role;
create function public.issue_pran_certificate(p_id uuid,p_staff uuid)
returns uuid language plpgsql security invoker set search_path=public as $$
declare candidate record; issued uuid;
begin
 if not exists(select 1 from staff where id=p_staff and active) then raise exception 'Staff required'; end if;
 select * into strict candidate from certificate_candidates where id=p_id;
 insert into certificate(member_id,fy,allocation_id,issued_at,issued_by,status,content_hash)
 values(candidate.member_id,candidate.fy,candidate.id,now(),p_staff,'issued',encode(sha256(convert_to(to_jsonb(candidate)::text,'UTF8')),'hex'))
 returning id into issued;
 insert into audit_log(actor,member_id,action,detail) values(p_staff,candidate.member_id,'Certificate issued',issued::text);
 return candidate.member_id;
end $$;
revoke all on function public.issue_pran_certificate(uuid,uuid) from public,anon,authenticated;
grant execute on function public.issue_pran_certificate(uuid,uuid) to service_role;
notify pgrst,'reload schema';
commit;
