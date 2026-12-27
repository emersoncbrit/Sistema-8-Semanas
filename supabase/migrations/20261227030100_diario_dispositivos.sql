alter table public.diario_devices add column owner uuid references auth.users(id) on delete cascade;
create index diario_devices_owner on public.diario_devices(owner);
