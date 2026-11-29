begin;

alter table public.dv_supporter_orders add column receipt_email_sent_at timestamptz;

create table public.dv_supporter_withdrawals (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null unique references public.dv_supporter_orders(id),
 full_name text not null check(char_length(full_name) between 2 and 120),
 email text not null check(char_length(email) between 3 and 254),
 received_at timestamptz not null default now(),
 email_sent_at timestamptz
);
alter table public.dv_supporter_withdrawals enable row level security;
revoke all on public.dv_supporter_withdrawals from public,anon,authenticated;
grant select on public.dv_supporter_withdrawals to service_role;

create function public.dv_supporter_receipt_contact(p_order uuid)
returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('email', u.email, 'sentAt', o.receipt_email_sent_at, 'completedAt', o.completed_at)
 from public.dv_supporter_orders o join auth.users u on u.id=o.user_id
 where o.id=p_order and o.environment='live' and o.completed_at is not null
   and u.email_confirmed_at is not null and u.email is not null;
$$;

create function public.dv_submit_supporter_withdrawal(p_purchase text,p_name text,p_email text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare entry public.dv_supporter_withdrawals%rowtype; purchase_id uuid; match_id uuid;
begin
 if p_purchase is null or p_purchase!~'^([A-Za-z0-9]{10,40}|[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12})$'
    or p_name is null or char_length(btrim(p_name)) not between 2 and 120
    or p_email is null or char_length(btrim(p_email)) not between 3 and 254 then return null;end if;
 if position('-' in p_purchase)>0 then match_id:=p_purchase::uuid;end if;
 select o.id into purchase_id from public.dv_supporter_orders o join auth.users u on u.id=o.user_id
 where (o.id=match_id or o.capture_id=upper(p_purchase))
   and o.environment='live' and o.completed_at is not null
   and u.email_confirmed_at is not null and lower(u.email)=lower(btrim(p_email))
 for update of o;
 if not found then return null;end if;

 insert into public.dv_supporter_withdrawals(order_id,full_name,email)
 values(purchase_id,btrim(p_name),lower(btrim(p_email))) on conflict(order_id) do nothing;
 select * into entry from public.dv_supporter_withdrawals where order_id=purchase_id;
 return jsonb_build_object('reference',entry.id,'orderId',entry.order_id,'fullName',entry.full_name,
  'email',entry.email,'receivedAt',entry.received_at,'sentAt',entry.email_sent_at);
end;$$;

create function public.dv_mark_supporter_confirmation_sent(p_kind text,p_reference uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_kind='purchase' then
  update public.dv_supporter_orders set receipt_email_sent_at=coalesce(receipt_email_sent_at,now())
  where id=p_reference and environment='live' and completed_at is not null;
 elsif p_kind='withdrawal' then
  update public.dv_supporter_withdrawals set email_sent_at=coalesce(email_sent_at,now()) where id=p_reference;
 end if;
end;$$;

revoke all on function public.dv_supporter_receipt_contact(uuid),
 public.dv_submit_supporter_withdrawal(text,text,text),public.dv_mark_supporter_confirmation_sent(text,uuid)
 from public,anon,authenticated;
grant execute on function public.dv_supporter_receipt_contact(uuid),
 public.dv_submit_supporter_withdrawal(text,text,text),public.dv_mark_supporter_confirmation_sent(text,uuid)
 to service_role;

notify pgrst,'reload schema';
commit;
