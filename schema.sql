create table public.workouts(
owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
plan jsonb not null check(jsonb_typeof(plan)='object' and not (plan ?| array['photos','measures'])),
updated_at timestamptz not null default now());
alter table public.workouts enable row level security;
revoke all on public.workouts from anon,public,authenticated;
grant select,insert,update,delete on public.workouts to authenticated;
create policy "own workouts" on public.workouts for all to authenticated using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
