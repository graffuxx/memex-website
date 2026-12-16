begin;
set local lock_timeout = '5s';

create table dv_private.first_flip_signup_tickets (
  session_id uuid primary key,
  ticket uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null default (now() + interval '45 minutes'),
  bound_user uuid unique references auth.users(id) on delete cascade
);
create table dv_private.first_flip_bonus_emails (
  email_key bytea primary key check (octet_length(email_key) = 32),
  claimed_at timestamptz not null default now()
);
alter table dv_private.first_flip_signup_tickets enable row level security;
alter table dv_private.first_flip_bonus_emails enable row level security;
revoke all on dv_private.first_flip_signup_tickets, dv_private.first_flip_bonus_emails
  from public, anon, authenticated, service_role;

create function public.issue_first_flip_signup(p_session uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare issued uuid;
begin
  insert into dv_private.first_flip_signup_tickets(session_id)
  values (p_session)
  on conflict (session_id) do update set
    ticket = case when first_flip_signup_tickets.expires_at <= now() then gen_random_uuid() else first_flip_signup_tickets.ticket end,
    expires_at = case when first_flip_signup_tickets.expires_at <= now() then excluded.expires_at else first_flip_signup_tickets.expires_at end
  where first_flip_signup_tickets.bound_user is null
  returning ticket into issued;
  return issued;
end;
$$;
revoke all on function public.issue_first_flip_signup(uuid) from public, anon, authenticated, service_role;
grant execute on function public.issue_first_flip_signup(uuid) to service_role;

create function dv_private.bind_first_flip_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
declare token text := to_jsonb(new)->'raw_user_meta_data'->>'duelverse_first_flip_ticket';
begin
  if coalesce(new.is_anonymous,false) or nullif(btrim(new.email),'') is null or
     token is null or token !~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    return new;
  end if;
  update dv_private.first_flip_signup_tickets
  set bound_user = new.id
  where ticket = token::uuid and bound_user is null and expires_at > now();
  return new;
end;
$$;
revoke all on function dv_private.bind_first_flip_signup() from public, anon, authenticated, service_role;
create trigger dv_bind_first_flip_signup after insert on auth.users
  for each row execute function dv_private.bind_first_flip_signup();

create function dv_private.grant_first_flip_signup(p_user uuid, p_mail text)
returns void language plpgsql security definer set search_path = '' as $$
declare email_digest bytea;
declare claimed bytea;
begin
  if not exists (select 1 from dv_private.first_flip_signup_tickets where bound_user = p_user) then return; end if;
  email_digest := public.dv_referral_email95(p_mail);
  if email_digest is null then return; end if;
  insert into dv_private.first_flip_bonus_emails(email_key) values(email_digest)
  on conflict do nothing returning email_key into claimed;
  if claimed is null then return; end if;
  for i in 1..3 loop
    perform public.dv_allocate_alpha56(p_user,gen_random_uuid(),'quest',0);
  end loop;
end;
$$;
revoke all on function dv_private.grant_first_flip_signup(uuid,text) from public, anon, authenticated, service_role;

-- Preserve verified-email and once-only welcome grants. The challenge gift is part of the same transaction.
create or replace function public.dv_initialize_account() returns void
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();mail text;fingerprint bytea;claimed bytea;granted uuid;i integer;
begin
 if u is null then raise exception 'Authentication required' using errcode='28000';end if;
 perform public.dv_initialize_base56();
 perform 1 from public.dv_profiles where user_id=u for update;
 select lower(btrim(email)) into mail from auth.users where id=u and email_confirmed_at is not null and not coalesce(is_anonymous,false);
 if nullif(mail,'') is null then return;end if;
 if exists(select 1 from public.dv_welcome_grants56 where user_id=u) then return;end if;
 select sha256(convert_to(mail,'UTF8')||secret) into fingerprint from dv_private.welcome_key57 where id=true;
 if fingerprint is null then raise exception 'Welcome gift configuration unavailable';end if;
 insert into dv_private.welcome_emails57(email_key) values(fingerprint) on conflict do nothing returning email_key into claimed;
 if claimed is null then return;end if;
 insert into public.dv_welcome_grants56(user_id) values(u) on conflict do nothing returning user_id into granted;
 if granted is not null then
  for i in 1..10 loop perform public.dv_allocate_alpha56(u,gen_random_uuid(),'starter',0);end loop;
  perform dv_private.grant_first_flip_signup(u,mail);
 end if;
end;
$$;
revoke all on function public.dv_initialize_account() from public,anon;
grant execute on function public.dv_initialize_account() to authenticated;
notify pgrst,'reload schema';
commit;
