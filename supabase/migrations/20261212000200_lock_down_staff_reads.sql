-- Restrict staff-directory reads to the signed-in staff member and authorized staff.
-- Prevents any authenticated member from enumerating active staff records.
alter table public.staff enable row level security;
drop policy if exists staff_read on public.staff;
create policy staff_read on public.staff
  for select to authenticated
  using (user_id = auth.uid() or is_staff());
