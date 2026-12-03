-- Customer verification, reusable default address, and safe shop status transition.
alter table public.customer_addresses
  add column if not exists is_default boolean not null default false;

with ranked as (select id,row_number() over (partition by customer_id order by created_at,id) as rn from public.customer_addresses) update public.customer_addresses a set is_default=true from ranked r where a.id=r.id and r.rn=1 and not exists (select 1 from public.customer_addresses x where x.customer_id=a.customer_id and x.is_default);

create unique index if not exists customer_addresses_one_default_per_customer
  on public.customer_addresses(customer_id) where is_default;

create or replace function public.set_first_customer_address_default()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from public.customer_addresses where customer_id = new.customer_id and is_default) then
    new.is_default := true;
  end if;
  return new;
end;
$$;

drop trigger if exists customer_addresses_default_on_insert on public.customer_addresses;
create trigger customer_addresses_default_on_insert
before insert on public.customer_addresses
for each row execute function public.set_first_customer_address_default();

create or replace function public.create_customer_checkout(
  p_market_id uuid,
  p_address_id uuid,
  p_items jsonb,
  p_customer_note text default null,
  p_locale text default 'hi'
)
returns uuid
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Please sign in before placing an order.';
  end if;
  if not exists (
    select 1 from auth.users
    where id = auth.uid() and email_confirmed_at is not null
  ) then
    raise exception 'Please verify your email before placing an order.';
  end if;
  return private.create_customer_checkout(p_market_id,p_address_id,p_items,p_customer_note,p_locale);
end;
$$;

revoke all on function public.create_customer_checkout(uuid,uuid,jsonb,text,text) from public;
grant execute on function public.create_customer_checkout(uuid,uuid,jsonb,text,text) to authenticated;

-- Allow the shop to hand packed orders to the delivery workflow.
create or replace function private.shop_update_order(target_order uuid, next_status order_status, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare current_order public.orders%rowtype;
begin
  if auth.uid() is null or not public.is_shop_member((select o.shop_id from public.orders o where o.id=target_order)) then
    raise exception 'Shop membership required' using errcode = '42501';
  end if;
  select * into current_order from public.orders where id=target_order for update;
  if not found then raise exception 'Order not found'; end if;
  if not (
    (current_order.status='pending' and next_status in ('accepted','rejected')) or
    (current_order.status='accepted' and next_status='packing') or
    (current_order.status='packing' and next_status='packed') or
    (current_order.status='packed' and next_status='out_for_delivery')
  ) then
    raise exception 'Invalid order status transition';
  end if;
  update public.orders set status=next_status,shop_note=coalesce(note,shop_note),
    accepted_at=case when next_status='accepted' then now() else accepted_at end,
    packed_at=case when next_status='packed' then now() else packed_at end
  where id=target_order;
  insert into public.order_events(order_id,actor_id,event_type,from_status,to_status,note)
  values(target_order,auth.uid(),'shop_status_change',current_order.status::text,next_status::text,note);
end;
$function$;

revoke all on function private.shop_update_order(uuid,order_status,text) from public;
grant execute on function private.shop_update_order(uuid,order_status,text) to authenticated;
