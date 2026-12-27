-- Inscrições independentes do diário. Somente o servidor acessa a fila.
create table public.diario_devices (
  endpoint text primary key,
  proof text not null,
  zone text not null,
  schedule text[] not null check(cardinality(schedule)=5),
  expires timestamptz not null default now()+interval '90 days',
  last_slot text
);
alter table public.diario_devices enable row level security;
revoke all on public.diario_devices from public,anon,authenticated;
grant select,insert,update,delete on public.diario_devices to service_role;

create function public.diario_secret(label text,initial text default null)
returns text language plpgsql security definer set search_path='' as $$
declare val text;
begin
  if label is null or label not in ('diario_vapid','diario_cron_token') then raise exception 'bad label'; end if;
  perform pg_advisory_xact_lock(65232511);
  select decrypted_secret into val from vault.decrypted_secrets where name=label;
  if val is null and initial is not null then
    perform vault.create_secret(initial,label);
    val:=initial;
  end if;
  return val;
end $$;
revoke all on function public.diario_secret(text,text) from public,anon,authenticated;
grant execute on function public.diario_secret(text,text) to service_role;
do $$ begin
  perform public.diario_secret('diario_cron_token',gen_random_uuid()::text||gen_random_uuid()::text);
end $$;

create function public.diario_due()
returns table(target text,slot text) language sql stable set search_path='' as $$
  with local_time as (
    select d.*, now() at time zone d.zone as dt from public.diario_devices d where expires>now()
  )
  select endpoint,to_char(dt,'YYYY-MM-DD HH24:MI') from local_time
  where last_slot is distinct from to_char(dt,'YYYY-MM-DD HH24:MI')
    and (to_char(dt,'HH24:MI')=any(schedule[1:4])
    or (extract(isodow from dt)=7 and to_char(dt,'HH24:MI')=schedule[5]))
  limit 100
$$;
revoke all on function public.diario_due() from public,anon,authenticated;
grant execute on function public.diario_due() to service_role;

create function public.diario_tick() returns void language plpgsql set search_path='' as $$
begin
  delete from public.diario_devices where expires<=now();
  if exists(select from public.diario_due()) then
    perform net.http_post(
      url:='https://sxvmjdqpzbxsjcccqouy.supabase.co/functions/v1/diario-push/dispatch',
      headers:=jsonb_build_object('Content-Type','application/json','x-diario-token',public.diario_secret('diario_cron_token')),
      body:='{}'::jsonb, timeout_milliseconds:=30000
    );
  end if;
end $$;
revoke all on function public.diario_tick() from public,anon,authenticated;
select cron.schedule('diario15-reminders','* * * * *','select public.diario_tick()');
