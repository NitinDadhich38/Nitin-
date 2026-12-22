-- Apply once after the paid membership migration. No existing rows are rewritten.
begin;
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
commit;
