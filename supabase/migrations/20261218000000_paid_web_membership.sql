begin;
-- Marketplace installations may already have the security audit table.
alter table public.audit_log
 add column if not exists actor uuid references public.staff(id),
 add column if not exists member_id uuid references public.member(id),
 add column if not exists at timestamptz default now(),
 add column if not exists detail text,
 add column if not exists before jsonb,
 add column if not exists after jsonb;
revoke insert,update,delete on public.audit_log from anon, authenticated;
alter table public.member_request enable row level security;
alter table public.consent enable row level security;
drop policy if exists request_public_insert on public.member_request;
revoke all on public.member_request, public.consent from anon, authenticated;
revoke insert, update, delete on public.member, public.payment, public.intake, public.intake_answer, public.stage_submission from anon, authenticated;
grant update(recognition,recognition_changed_at) on public.member to authenticated;
grant update(value_text,answered_at,answered_by) on public.intake_answer to authenticated;
create unique index member_email_normalized on public.member(lower(email));
create unique index member_identity on public.member(user_id) where user_id is not null;
create unique index joining_reference on public.payment(lower(trim(reference))) where kind='joining' and reverses_payment_id is null;
alter table public.member add column request_id uuid unique references public.member_request(id);

-- Browser roles only have recognition column privileges. Trusted server links verified identities.
create or replace function public.guard_member_self_update() returns trigger
language plpgsql security invoker set search_path=public as $$
begin
 if current_user in ('anon','authenticated') and
    (to_jsonb(new)-'recognition'-'recognition_changed_at') is distinct from
    (to_jsonb(old)-'recognition'-'recognition_changed_at') then
   raise exception 'restricted membership field';
 end if;
 return new;
end $$;

create function public.open_paid_member(p_staff uuid,p_request uuid,p_details jsonb,p_questions jsonb)
returns public.member language plpgsql security invoker set search_path=public as $$
declare
 r member_request;
 m member;
 i uuid;
 paid date := (p_details->>'receivedOn')::date;
 y int := extract(year from paid - interval '3 months');
begin
 select * into strict r from member_request where id=p_request and decision='accepted' and decided_at is not null and decided_by is not null for update;
 if not exists(select 1 from staff where id=p_staff and active)
    or exists(select 1 from staff where lower(email)=lower(r.email))
    or lower(trim(r.email)) is distinct from lower(trim(p_details->>'email'))
    or paid > (now() at time zone 'Asia/Kolkata')::date
    or coalesce(trim(p_details->>'reference'),'')=''
    or (p_details->>'reserve')::numeric < 0 or (p_details->>'fee')::numeric < 0
    or coalesce(jsonb_array_length(p_questions),0)=0 then
   raise exception 'invalid activation';
 end if;
 insert into member(request_id,full_name,email,phone,city,plan_code,fy_pool,manager_id)
 values(r.id,trim(p_details->>'fullName'),lower(trim(r.email)),p_details->>'phone',p_details->>'city',p_details->>'plan',
 'FY'||y||'-'||right((y+1)::text,2),p_staff) returning * into m;
 insert into payment(member_id,kind,amount_inr,received_on,reference,method,reserve_portion,fee_portion,recorded_by)
 values(m.id,'joining',(p_details->>'amount')::numeric,paid,trim(p_details->>'reference'),p_details->>'method',
 (p_details->>'reserve')::numeric,(p_details->>'fee')::numeric,p_staff);
 insert into intake(member_id,fy) values(m.id,m.fy_pool) returning id into i;
 insert into intake_answer(intake_id,section,question_code,prompt,data_class)
 select i,q.section,q.code,q.prompt,q.cls from jsonb_to_recordset(p_questions) q(section text,code text,prompt text,cls text);
 insert into timeline_event(member_id,kind,text) values(m.id,'member','Payment verified. Your questionnaire is ready.');
 insert into audit_log(actor,member_id,action,detail) values(p_staff,m.id,'Member created','Payment verified for request '||r.id);
 return m;
end $$;
revoke all on function public.open_paid_member(uuid,uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.open_paid_member(uuid,uuid,jsonb,jsonb) to service_role;

create or replace function public.get_request_status(p_token uuid)
returns table(id uuid,name text,plan_interest text,contact_pref text,has_referral boolean,decision text,decided_at timestamptz,created_at timestamptz,member_opened boolean)
language sql stable security invoker set search_path=public as $$
 select r.id,r.name,r.plan_interest,r.contact_pref,coalesce(trim(r.invited_by),'')<>'',r.decision,r.decided_at,r.created_at,
 exists(select 1 from member m where m.request_id=r.id)
 from member_request r where r.status_token=p_token
$$;
revoke all on function public.get_request_status(uuid) from public,anon,authenticated;
grant execute on function public.get_request_status(uuid) to service_role;

create function public.close_submitted_intake() returns trigger language plpgsql set search_path=public as $$
begin
 if not exists(select 1 from member where id=new.member_id and stage=new.stage) then raise exception 'wrong stage'; end if;
 if new.stage='intake' then
   update intake i set status='submitted',submitted_at=now()
    where i.member_id=new.member_id and i.status='draft'
      and exists(select 1 from intake_answer a where a.intake_id=i.id and length(trim(a.value_text))>0);
   if not found then raise exception 'no answered draft'; end if;
 end if;
 return new;
end $$;
create trigger close_submitted_intake before insert on public.stage_submission
 for each row execute function public.close_submitted_intake();
update public.intake i set status='submitted',submitted_at=s.submitted_at
from public.stage_submission s where s.member_id=i.member_id and s.stage='intake' and i.status='draft';
-- Open a minimal evidence checklist with intake approval, including for members
-- already waiting on an empty checklist. Members may mark items unavailable.
create function public.prepare_member_evidence() returns trigger language plpgsql set search_path=public as $$
begin
 if new.stage='documents' and not exists(select 1 from document where member_id=new.id and fy=new.fy_pool) then
   insert into document(member_id,fy,kind,label) values
     (new.id,new.fy_pool,'energy','Household electricity and fuel totals (redacted)'),
     (new.id,new.fy_pool,'travel','Travel summary by route and cabin, without booking codes');
   if new.plan_code='two' then
     insert into document(member_id,fy,kind,label) values
       (new.id,new.fy_pool,'aviation','Aircraft fuel summary, including positioning legs');
   end if;
 end if;
 return new;
end $$;
create trigger prepare_member_evidence after update of stage on public.member
 for each row execute function public.prepare_member_evidence();
update public.member m set stage=stage where stage='documents'
 and not exists(select 1 from public.document d where d.member_id=m.id and d.fy=m.fy_pool);
-- All document mutations are scoped by server routes. Service-role updates
-- cannot use the old trigger's auth.uid() staff check.
revoke insert,update,delete on public.document,public.factor,public.factor_set from anon,authenticated;
drop policy if exists membership_write_own_folder on storage.objects;
drop trigger document_member_guard on public.document;
revoke update on public.assumption from anon,authenticated;
grant update(status,confirmed_at,confirmed_by) on public.assumption to authenticated;
create function public.require_reviewed_evidence() returns trigger language plpgsql set search_path=public as $$
begin
 if new.to_stage='footprint' and exists(select 1 from document where member_id=new.member_id and status not in ('verified','not_available')) then
  raise exception 'Review outstanding records before approving documents';
 end if;
 return new;
end $$;
create trigger require_reviewed_evidence before insert on public.stage_approval
 for each row execute function public.require_reviewed_evidence();
commit;
