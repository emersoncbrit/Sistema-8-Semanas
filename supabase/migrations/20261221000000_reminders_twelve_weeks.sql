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
