begin;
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
commit;
