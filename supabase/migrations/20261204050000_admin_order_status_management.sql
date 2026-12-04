-- Allow admins to manage an order's operational status from the admin console.
-- Keep all changes behind an explicit admin check and record each transition.
create or replace function private.admin_update_order_status(
  p_order_id uuid,
  p_status text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_order public.orders%rowtype;
  v_next public.order_status;
  v_note text := nullif(trim(coalesce(p_note,'')),'');
begin
  if not public.is_admin() then
    raise exception 'Admin access required.' using errcode='42501';
  end if;

  if p_status not in ('pending','accepted','packing','packed','assigned','picked_up','out_for_delivery','delivered') then
    raise exception 'Invalid order status.';
  end if;
  v_next := p_status::public.order_status;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then raise exception 'Order not found.'; end if;
  if v_order.status in ('cancelled','rejected') then
    raise exception 'Cancelled or rejected orders cannot be reopened.';
  end if;
  if v_order.status = 'delivered' and v_next <> 'delivered' then
    raise exception 'Delivered orders cannot be moved backwards.';
  end if;

  update public.orders
  set status = v_next,
      shop_note = coalesce(v_note, shop_note)
  where id = p_order_id;

  if v_next in ('assigned','picked_up','out_for_delivery','delivered') then
    update public.deliveries
    set status = v_next::text,
        delivered_at = case when v_next = 'delivered' then coalesce(delivered_at, now()) else delivered_at end,
        picked_up_at = case when v_next = 'picked_up' then coalesce(picked_up_at, now()) else picked_up_at end,
        delivery_note = coalesce(v_note, delivery_note)
    where order_id = p_order_id
      and status <> 'failed';
  end if;

  insert into public.order_events(checkout_id,order_id,actor_id,event_type,from_status,to_status,note)
  values(v_order.checkout_id,p_order_id,auth.uid(),'admin_status_change',v_order.status::text,v_next::text,v_note);

  insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,before_data,after_data)
  values(auth.uid(),'order_status_updated','order',p_order_id,
    jsonb_build_object('status',v_order.status,'checkout_id',v_order.checkout_id),
    jsonb_build_object('status',v_next,'note',v_note));
end;
$function$;

revoke all on function private.admin_update_order_status(uuid,text,text) from public;
grant execute on function private.admin_update_order_status(uuid,text,text) to authenticated;

create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_status text,
  p_note text default null
)
returns void
language sql
set search_path to ''
as $function$
  select private.admin_update_order_status(p_order_id,p_status,p_note);
$function$;

revoke all on function public.admin_update_order_status(uuid,text,text) from public;
grant execute on function public.admin_update_order_status(uuid,text,text) to authenticated;
