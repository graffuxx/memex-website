create table public.first_flip_campaign_visits (
  session_id uuid primary key,
  source text not null check (source in (
    'direct', 'instagram', 'tiktok', 'reddit', 'discord', 'telegram',
    'youtube', 'foundplay', 'creator', 'test', 'other'
  )),
  stage smallint not null check (stage between 1 and 3),
  first_seen_at timestamptz not null default now()
);

alter table public.first_flip_campaign_visits enable row level security;
revoke all on public.first_flip_campaign_visits from public, anon, authenticated;
grant select, insert, update on public.first_flip_campaign_visits to service_role;

create function public.record_first_flip_campaign(p_session uuid, p_source text, p_stage smallint)
returns void
language sql
set search_path = ''
as $$
  insert into public.first_flip_campaign_visits (session_id, source, stage)
  values (p_session, p_source, p_stage)
  on conflict (session_id) do update set stage = excluded.stage
  where first_flip_campaign_visits.stage < excluded.stage;
$$;

revoke all on function public.record_first_flip_campaign(uuid, text, smallint) from public, anon, authenticated;
grant execute on function public.record_first_flip_campaign(uuid, text, smallint) to service_role;
