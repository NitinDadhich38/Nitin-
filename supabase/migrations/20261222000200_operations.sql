begin;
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
commit;
