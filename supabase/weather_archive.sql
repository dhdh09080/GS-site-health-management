create table public.weather_archive (
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 day date not null,
 slot text not null check(slot in ('forecast','am','pm')),
 captured_at timestamptz not null default now(),
 payload jsonb not null,
 primary key(workspace_id,day,slot)
);
alter table public.weather_archive enable row level security;
revoke all on public.weather_archive from public,anon,authenticated;
grant select on public.weather_archive to authenticated;
grant select,insert on public.weather_archive to service_role;
create policy archive_site_read on public.weather_archive for select to authenticated
 using(exists(select 1 from public.workspaces w where w.id=workspace_id and w.status='active'
 and (w.owner_id=auth.uid() or exists(select 1 from public.workspace_members m where m.workspace_id=w.id and m.user_id=auth.uid()))));

select vault.create_secret(gen_random_uuid()::text || gen_random_uuid()::text,'weather_archive_key');
create function public.weather_archive_auth(token text) returns boolean language sql security definer set search_path='' as $$
 select exists(select from vault.decrypted_secrets where name='weather_archive_key' and decrypted_secret=token)
$$;
revoke all on function public.weather_archive_auth(text) from public,anon,authenticated;
grant execute on function public.weather_archive_auth(text) to service_role;
create function public.capture_weather_archive(kind text) returns bigint language sql security invoker set search_path='' as $$
 select net.http_post(url:='https://zobflntvegpunktphauf.supabase.co/functions/v1/weather-archive',
 headers:=jsonb_build_object('Content-Type','application/json','x-archive-token',(select decrypted_secret from vault.decrypted_secrets where name='weather_archive_key')),
 body:=jsonb_build_object('slot',kind),timeout_milliseconds:=55000)
 where exists(select from public.workspaces w where status='active' and address<>'' and latitude<>0 and longitude<>0
 and not exists(select from public.weather_archive a where a.workspace_id=w.id and a.day=(now() at time zone 'Asia/Seoul')::date and a.slot=kind))
$$;
revoke all on function public.capture_weather_archive(text) from public,anon,authenticated;
-- UTC schedules, retry missing snapshots twice.
select cron.schedule('health-archive-forecast','0,5,10 21 * * *',$job$select public.capture_weather_archive('forecast')$job$);
select cron.schedule('health-archive-am','45,50,55 0 * * *',$job$select public.capture_weather_archive('am')$job$);
select cron.schedule('health-archive-pm','45,50,55 5 * * *',$job$select public.capture_weather_archive('pm')$job$);
