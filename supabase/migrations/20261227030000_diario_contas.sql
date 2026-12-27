-- Only the owner can read. Keep a revision even after clearing all personal data.
create table public.diario_contas (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  payload jsonb check (payload is null or (jsonb_typeof(payload)='object' and octet_length(payload::text)<=4000000)),
  updated_at timestamptz not null default now()
);
alter table public.diario_contas enable row level security;
revoke all on public.diario_contas from public,anon,authenticated;
grant select on public.diario_contas to authenticated;
create policy diario_read_self on public.diario_contas for select to authenticated using ((select auth.uid())=owner);
create function public.diario_save(expected uuid,content jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); result uuid;
begin
  if me is null then raise exception 'authentication required'; end if;
  if expected is null then
    insert into public.diario_contas(owner,payload) values(me,content)
      on conflict(owner) do nothing returning revision into result;
  else
    update public.diario_contas set payload=content,revision=gen_random_uuid(),updated_at=now()
      where owner=me and revision=expected returning revision into result;
  end if;
  if result is null then raise exception 'revision_conflict' using errcode='PT409';end if;
  return result;
end $$;
revoke all on function public.diario_save(uuid,jsonb) from public,anon;
grant execute on function public.diario_save(uuid,jsonb) to authenticated;
