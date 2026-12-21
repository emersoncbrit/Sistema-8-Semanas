create table public.private_progress (
 owner uuid primary key references auth.users(id) on delete cascade,
 revision uuid not null default gen_random_uuid(),
 payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text) <= 8000000)
);
alter table public.private_progress enable row level security;
revoke all on public.private_progress from public, anon, authenticated;
grant select, insert, update, delete on public.private_progress to authenticated;
create policy own_progress on public.private_progress for all to authenticated
 using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
