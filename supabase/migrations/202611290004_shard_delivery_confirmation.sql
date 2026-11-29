begin;

alter table public.dv_shard_orders81
 add column delivery_confirmed_at timestamptz,
 add column delivery_confirmation_version text,
 add constraint dv_shard_delivery_confirmation_check81 check(
  (delivery_confirmed_at is null and delivery_confirmation_version is null)
  or (delivery_confirmed_at is not null and delivery_confirmation_version is not null and environment='live')
 );

create function public.dv_prepare_shard_order_with_delivery81(
 p_user uuid,p_request uuid,p_product text,p_delivery_confirmation text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare prepared jsonb; item public.dv_shard_orders81%rowtype;
begin
 if p_delivery_confirmation is distinct from 'shards-immediate-v1' then
  raise exception 'A current delivery confirmation is required';
 end if;
 prepared:=public.dv_prepare_shard_order81(p_user,p_request,p_product,'live');
 update public.dv_shard_orders81
 set delivery_confirmed_at=now(),delivery_confirmation_version=p_delivery_confirmation
 where id=(prepared->>'id')::uuid and user_id=p_user and environment='live'
 and completed_at is null and delivery_confirmed_at is null
 returning * into item;
 if found then return to_jsonb(item);end if;
 return prepared;
end;$$;

revoke all on function public.dv_prepare_shard_order_with_delivery81(uuid,uuid,text,text)
 from public,anon,authenticated;
grant execute on function public.dv_prepare_shard_order_with_delivery81(uuid,uuid,text,text) to service_role;

notify pgrst,'reload schema';
commit;
