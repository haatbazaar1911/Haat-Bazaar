-- Restrict direct writes to transactional records. All mutations use validated RPC workflows.
revoke insert, update, delete on public.checkouts from anon, authenticated;
revoke insert, update, delete on public.orders from anon, authenticated;
revoke insert, update, delete on public.order_items from anon, authenticated;
revoke insert, update, delete on public.deliveries from anon, authenticated;
revoke insert, update, delete on public.order_events from anon, authenticated;
revoke insert, update, delete on public.admin_audit_logs from anon, authenticated;
grant select on public.checkouts, public.orders, public.order_items, public.deliveries, public.order_events, public.admin_audit_logs to authenticated;
grant select on public.checkouts, public.orders, public.order_items to anon;

create or replace function public.shop_update_order(target_order uuid,next_status public.order_status,note text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare current_order public.orders%rowtype;
begin
  if auth.uid() is null or not public.is_shop_member((select o.shop_id from public.orders o where o.id=target_order)) then
    raise exception 'Shop membership required' using errcode = '42501';
  end if;
  select * into current_order from public.orders where id=target_order for update;
  if not found then raise exception 'Order not found'; end if;
  if not ((current_order.status='pending' and next_status in ('accepted','rejected')) or (current_order.status='accepted' and next_status='packing') or (current_order.status='packing' and next_status='packed')) then
    raise exception 'Invalid order status transition';
  end if;
  update public.orders set status=next_status,shop_note=coalesce(note,shop_note),
    accepted_at=case when next_status='accepted' then now() else accepted_at end,
    packed_at=case when next_status='packed' then now() else packed_at end where id=target_order;
  insert into public.order_events(order_id,actor_id,event_type,from_status,to_status,note)
  values(target_order,auth.uid(),'shop_status_change',current_order.status::text,next_status::text,note);
end;
$$;

create or replace function public.partner_update_delivery(target_order uuid,next_status text,note text default null,collected_amount numeric default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare current_delivery public.deliveries%rowtype;
begin
  select * into current_delivery from public.deliveries where order_id=target_order and partner_id=auth.uid() for update;
  if not found then raise exception 'Assigned delivery not found' using errcode = '42501'; end if;
  if not ((current_delivery.status='assigned' and next_status='picked_up') or (current_delivery.status='picked_up' and next_status='out_for_delivery') or (current_delivery.status='out_for_delivery' and next_status='delivered') or (current_delivery.status in ('assigned','picked_up','out_for_delivery') and next_status='failed')) then
    raise exception 'Invalid delivery status transition';
  end if;
  if collected_amount is not null and collected_amount < 0 then raise exception 'Collected amount cannot be negative'; end if;
  update public.deliveries set status=next_status,delivery_note=coalesce(note,delivery_note),
    picked_up_at=case when next_status='picked_up' then now() else picked_up_at end,
    delivered_at=case when next_status='delivered' then now() else delivered_at end,
    cod_collected=case when collected_amount is null then cod_collected else collected_amount end
    where id=current_delivery.id;
  insert into public.order_events(order_id,actor_id,event_type,from_status,to_status,note)
  values(target_order,auth.uid(),'delivery_status_change',current_delivery.status,next_status,note);
end;
$$;
revoke all on function public.shop_update_order(uuid,public.order_status,text) from public;
revoke all on function public.partner_update_delivery(uuid,text,text,numeric) from public;
grant execute on function public.shop_update_order(uuid,public.order_status,text) to authenticated;
grant execute on function public.partner_update_delivery(uuid,text,text,numeric) to authenticated;
