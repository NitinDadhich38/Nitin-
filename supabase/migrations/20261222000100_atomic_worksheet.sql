begin;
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
commit;
