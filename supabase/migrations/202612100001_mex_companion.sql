begin;

create table public.dv_mex_companions(
 user_id uuid primary key references public.dv_profiles(user_id) on delete cascade,
 satiety double precision not null default 74 check(satiety between 0 and 100),
 energy double precision not null default 65 check(energy between 0 and 100),
 mood double precision not null default 72 check(mood between 0 and 100),
 sleeping boolean not null default false,
 comments_enabled boolean not null default true,
 updated_at timestamptz not null default now()
);

create table public.dv_mex_rounds(
 user_id uuid not null references public.dv_profiles(user_id) on delete cascade,
 source text not null check(source in ('online','account')),
 match_id uuid not null,
 round_no integer not null check(round_no>0),
 mood_gain integer not null check(mood_gain in (10,16)),
 primary key(user_id,source,match_id,round_no)
);

alter table public.dv_mex_companions enable row level security;
alter table public.dv_mex_rounds enable row level security;
revoke all on table public.dv_mex_companions,public.dv_mex_rounds from public,anon,authenticated,service_role;

create function public.dv_mex_elapsed(p_pet public.dv_mex_companions,p_at timestamptz)
 returns public.dv_mex_companions language plpgsql immutable set search_path='' as $$
declare hours double precision; asleep double precision; awake double precision; time_to_full double precision;
begin
 p_at:=greatest(p_pet.updated_at,p_at);
 hours:=extract(epoch from p_at-p_pet.updated_at)/3600;
 time_to_full:=(100-p_pet.energy)/30;
 asleep:=case when p_pet.sleeping then least(hours,time_to_full) else 0 end;
 awake:=hours-asleep;
 p_pet.satiety:=greatest(0,p_pet.satiety-2*asleep-6*awake);
 p_pet.energy:=greatest(0,least(100,p_pet.energy+30*asleep-4*awake));
 p_pet.mood:=greatest(0,p_pet.mood-asleep-5*awake);
 p_pet.sleeping:=p_pet.sleeping and hours<time_to_full;
 p_pet.updated_at:=p_at;
 return p_pet;
end;$$;

create function public.dv_mex_account(p_action text default 'read',p_comments boolean default null)
 returns jsonb language plpgsql security definer set search_path='' as $$
declare player uuid:=auth.uid(); pet public.dv_mex_companions; reaction text;
begin
 if player is null or not exists(
  select 1 from public.dv_profiles p join auth.users u on u.id=p.user_id
  where p.user_id=player and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
 ) then raise exception 'Sign in with a verified player account' using errcode='42501';end if;
 if p_action is null or p_action not in ('read','feed','play','sleep','wake','comments')
  or (p_action='comments') is distinct from (p_comments is not null)
 then raise exception 'Unknown Mex action' using errcode='22023';end if;

 insert into public.dv_mex_companions(user_id) values(player) on conflict do nothing;
 select * into strict pet from public.dv_mex_companions where user_id=player for update;
 pet:=public.dv_mex_elapsed(pet,clock_timestamp());

 case p_action
  when 'feed' then pet.satiety:=least(100,pet.satiety+32);reaction:='fed';
  when 'play' then
   if pet.sleeping or pet.energy<20 or pet.satiety<15 then reaction:='needs_rest';
   else pet.mood:=least(100,pet.mood+34);pet.energy:=pet.energy-8;pet.satiety:=pet.satiety-5;reaction:='played';
   end if;
  when 'sleep' then
   pet.sleeping:=pet.energy<100;
   reaction:=case when pet.sleeping then 'asleep' else 'rested' end;
  when 'wake' then pet.sleeping:=false;reaction:='awake';
  when 'comments' then pet.comments_enabled:=p_comments;
  else null;
 end case;

 if p_action<>'read' then
  update public.dv_mex_companions set satiety=pet.satiety,energy=pet.energy,mood=pet.mood,
   sleeping=pet.sleeping,comments_enabled=pet.comments_enabled,updated_at=pet.updated_at where user_id=player;
 end if;
 return jsonb_build_object('satiety',round(pet.satiety::numeric),'energy',round(pet.energy::numeric),
  'mood',round(pet.mood::numeric),'sleeping',pet.sleeping,'commentsEnabled',pet.comments_enabled,'reaction',reaction);
end;$$;

create function public.dv_mex_capture_round() returns trigger
 language plpgsql security definer set search_path='' as $$
declare
 g jsonb:=new.state->'game';
 rn integer;
 source text;
 winner integer;
 player record;
 gain integer;
 pet public.dv_mex_companions;
 players uuid[];
begin
 if g->>'finished' is distinct from 'true'
  or g->>'placements' is distinct from '18'
  or new.state->>'forfeit' is not null
  or (old.state->>'round'=new.state->>'round' and old.state->'game'->>'finished'='true')
 then return new;end if;

 rn:=(new.state->>'round')::integer;
 winner:=(g->>'winner')::integer;
 if tg_table_name='dv_pvp90' then
  if new.state->>'ruleset' is distinct from 'pvp-90'
   or coalesce(new.state->>'phase','') not in ('between','ended') then return new;end if;
  source:='online';
  players:=array[new.host_id,new.guest_id];
 else
  if new.state->>'ruleset' is distinct from 'account-50' or not new.active then return new;end if;
  source:='account';
  players:=array[new.user_id];
 end if;

 for player in select seats.user_id,seats.seat from unnest(players) with ordinality as seats(user_id,seat)
  join public.dv_profiles p on p.user_id=seats.user_id join auth.users u on u.id=p.user_id
  where u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
  order by seats.user_id
 loop
  gain:=case when winner=player.seat-1 then 16 else 10 end;
  insert into public.dv_mex_rounds(user_id,source,match_id,round_no,mood_gain)
   values(player.user_id,source,new.id,rn,gain) on conflict do nothing;
  if not found then continue;end if;

  insert into public.dv_mex_companions(user_id) values(player.user_id) on conflict do nothing;
  select * into strict pet from public.dv_mex_companions where user_id=player.user_id for update;
  pet:=public.dv_mex_elapsed(pet,clock_timestamp());
  update public.dv_mex_companions set satiety=pet.satiety,energy=pet.energy,mood=least(100,pet.mood+gain),
   sleeping=pet.sleeping,updated_at=pet.updated_at where user_id=player.user_id;
 end loop;
 return new;
end;$$;

create trigger dv_mex_online_round after update of state on public.dv_pvp90
 for each row execute function public.dv_mex_capture_round();
create trigger dv_mex_account_round after update of state on public.dv_game_sessions50
 for each row execute function public.dv_mex_capture_round();
revoke all on function public.dv_mex_elapsed(public.dv_mex_companions,timestamptz),
 public.dv_mex_capture_round(),public.dv_mex_account(text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.dv_mex_account(text,boolean) to authenticated;
commit;
