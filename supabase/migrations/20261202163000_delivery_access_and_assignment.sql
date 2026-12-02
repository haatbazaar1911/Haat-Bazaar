alter table public.deliveries add column if not exists delivery_snapshot jsonb not null default '{}'::jsonb;
drop policy if exists "orders assigned delivery partner" on public.orders;
create policy "orders assigned delivery partner" on public.orders for select to authenticated using (exists(select 1 from public.deliveries d where d.order_id=id and d.partner_id=auth.uid()));
drop policy if exists "order items assigned delivery partner" on public.order_items;
create policy "order items assigned delivery partner" on public.order_items for select to authenticated using (exists(select 1 from public.orders o join public.deliveries d on d.order_id=o.id where o.id=order_id and d.partner_id=auth.uid()));
create or replace function public.admin_assign_delivery(p_order_id uuid,p_partner_id uuid) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_delivery_id uuid; v_admin uuid:=auth.uid(); v_checkout uuid;
begin
 if not public.is_admin() then raise exception 'Admin access required.'; end if;
 if not exists(select 1 from public.profiles where id=p_partner_id) then raise exception 'Delivery partner account not found.'; end if;
 select checkout_id into v_checkout from public.orders where id=p_order_id;
 if v_checkout is null then raise exception 'Order not found.'; end if;
 update public.deliveries set partner_id=p_partner_id,status='assigned',assigned_at=now() where order_id=p_order_id returning id into v_delivery_id;
 if v_delivery_id is null then raise exception 'Delivery record not found.'; end if;
 update public.orders set status='assigned' where id=p_order_id and status in ('pending','accepted','packing','packed');
 insert into public.order_events(checkout_id,order_id,actor_id,event_type,to_status,note) values(v_checkout,p_order_id,v_admin,'delivery_assigned','assigned','Admin assigned a delivery partner.');
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data) values(v_admin,'assign_delivery','order',p_order_id,jsonb_build_object('partner_id',p_partner_id));
 return v_delivery_id;
end; $$;
revoke all on function public.admin_assign_delivery(uuid,uuid) from public,anon;
grant execute on function public.admin_assign_delivery(uuid,uuid) to authenticated;