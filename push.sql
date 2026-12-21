create extension if not exists pg_cron;
create extension if not exists pg_net;
select vault.create_secret(gen_random_uuid()::text,'training_cron_token');
create table public.training_devices(
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 endpoint text not null check(length(endpoint) between 30 and 2048 and endpoint ~ '^https://(fcm[.]googleapis[.]com|([a-z0-9-]+[.])*push[.]apple[.]com|updates[.]push[.]services[.]mozilla[.]com)/'),
 zone text not null check(length(zone)<80),
 reminder time not null,
 sent date,
 primary key(owner,endpoint)
);
alter table public.training_devices enable row level security;
revoke all on public.training_devices from public,anon,authenticated;
grant select,delete,insert(owner,endpoint,zone,reminder),update(owner,endpoint,zone,reminder) on public.training_devices to authenticated;
grant all on public.training_devices to service_role;
create policy own_devices on public.training_devices for all to authenticated using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
create function public.training_secret(label text, initial text default null) returns text
language plpgsql security definer set search_path='' as $$
declare v text;
begin
 if label not in ('training_cron_token','training_vapid') then raise exception 'invalid label'; end if;
 perform pg_advisory_xact_lock(892318);
 select decrypted_secret into v from vault.decrypted_secrets where name=label;
 if v is null and initial is not null then
 perform vault.create_secret(initial,label); v:=initial;
 end if;
 return v;
end $$;
revoke all on function public.training_secret(text,text) from public,anon,authenticated;
grant execute on function public.training_secret(text,text) to service_role;

create or replace function public.training_due() returns table(uid uuid,target text,day_local date)
language sql security definer set search_path='' as $$
 select d.owner,d.endpoint,t.local_now::date
 from public.training_devices d join public.workouts w on d.owner=w.owner
 join pg_catalog.pg_timezone_names z on d.zone=z.name
 cross join lateral (select timezone(z.name,now()) as local_now) t
 cross join lateral (
   select case when w.plan->>'active12' = 'true' then w.plan->'twelve' else w.plan end as cycle,
          coalesce(w.plan->>'active12','false') = 'true' as extended
 ) cfg
 cross join lateral (
   select (t.local_now::date - date '1970-01-01') -
     (case when cfg.cycle->>'start' ~ '^[0-9]{1,6}$' then (cfg.cycle->>'start')::integer end) as n
 ) a
 where a.n between 0 and (case when cfg.extended then 83 else 55 end)
 and t.local_now::time>=d.reminder and t.local_now::time-d.reminder < interval '5 minutes'
 and d.sent is distinct from t.local_now::date
 and coalesce(cfg.cycle->'logs'->(a.n::text)->>'done','false')<>'true'
 and case when cfg.extended then extract(dow from t.local_now)::int in (1,2,4,5)
          else coalesce(cfg.cycle->'logs'->(a.n::text)->>'rest',
            (cfg.cycle->'rest' @> jsonb_build_array(extract(dow from t.local_now)::int))::text)='false' end
 limit 100
$$;
revoke all on function public.training_due() from public,anon,authenticated;
grant execute on function public.training_due() to service_role;
select cron.schedule('training-reminders','* * * * *',$job$
select net.http_post(url:='https://sxvmjdqpzbxsjcccqouy.supabase.co/functions/v1/training-push',
headers:=jsonb_build_object('Content-Type','application/json','x-training-token',public.training_secret('training_cron_token')),
body:='{}'::jsonb,timeout_milliseconds:=25000)
where exists(select from public.training_devices) and exists(select from public.training_due())
$job$);
