begin;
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
