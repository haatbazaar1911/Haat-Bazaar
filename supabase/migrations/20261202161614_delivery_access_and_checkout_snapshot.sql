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
-- Recreate checkout to copy the validated address snapshot into each assigned-delivery record.
create or replace function public.create_customer_checkout(p_market_id uuid,p_address_id uuid,p_items jsonb,p_customer_note text default null,p_locale text default 'hi')
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare
 v_customer uuid:=auth.uid(); v_address public.customer_addresses%rowtype; v_checkout uuid; v_line record; v_order_id uuid;
 v_subtotal numeric(12,2):=0; v_total numeric(12,2); v_listing public.shop_listings%rowtype; v_shop public.shops%rowtype;
 v_product_name text; v_count integer;
begin
 if v_customer is null then raise exception 'Please sign in before placing an order.'; end if;
 if jsonb_typeof(p_items)<>'array' then raise exception 'Cart items must be a list.'; end if;
 select count(*) into v_count from jsonb_to_recordset(p_items) as x(listing_id uuid,quantity numeric);
 if v_count<1 or v_count>50 then raise exception 'Your cart must contain between 1 and 50 items.'; end if;
 if not exists(select 1 from public.markets where id=p_market_id and is_active) then raise exception 'Selected market is not active.'; end if;
 select * into v_address from public.customer_addresses where id=p_address_id and customer_id=v_customer;
 if not found then raise exception 'Please select one of your saved delivery addresses.'; end if;
 if v_address.market_id is not null and v_address.market_id<>p_market_id then raise exception 'Delivery address and selected market do not match.'; end if;
 for v_line in select listing_id,sum(quantity)::numeric(12,3) quantity from jsonb_to_recordset(p_items) as x(listing_id uuid,quantity numeric) group by listing_id loop
  if v_line.listing_id is null or v_line.quantity<=0 or v_line.quantity>1000 then raise exception 'Invalid item quantity.'; end if;
  select l.* into v_listing from public.shop_listings l where l.id=v_line.listing_id for update;
  if not found then raise exception 'One of your selected products is no longer available.'; end if;
  select s.* into v_shop from public.shops s where s.id=v_listing.shop_id;
  if v_shop.market_id<>p_market_id or v_shop.status<>'approved' or not v_shop.is_open or v_listing.status<>'active' or not v_listing.is_available then raise exception 'One of your selected products is no longer available.'; end if;
  if v_listing.stock_quantity<v_line.quantity then raise exception 'Insufficient stock for one of your selected products.'; end if;
  if not exists(select 1 from public.catalogue_products p where p.id=v_listing.product_id and p.is_active) then raise exception 'One of your selected catalogue products is unavailable.'; end if;
  v_subtotal:=v_subtotal+(v_listing.price*v_line.quantity);
 end loop;
 v_total:=v_subtotal+25;
 insert into public.checkouts(customer_id,market_id,address_id,delivery_snapshot,subtotal,delivery_charge,total_amount,payment_method,payment_status,status,customer_note)
 values(v_customer,p_market_id,p_address_id,jsonb_build_object('recipient_name',v_address.recipient_name,'phone',v_address.phone,'district',v_address.district,'village',v_address.village,'address_line',v_address.address_line,'landmark',v_address.landmark,'delivery_instructions',v_address.delivery_instructions),v_subtotal,25,v_total,'cod','pending','placed',nullif(trim(coalesce(p_customer_note,'')),''))
 returning id into v_checkout;
 for v_line in select listing_id,sum(quantity)::numeric(12,3) quantity from jsonb_to_recordset(p_items) as x(listing_id uuid,quantity numeric) group by listing_id loop
  select l.* into v_listing from public.shop_listings l where l.id=v_line.listing_id for update;
  update public.shop_listings set stock_quantity=stock_quantity-v_line.quantity,is_available=(stock_quantity-v_line.quantity)>0,status=case when (stock_quantity-v_line.quantity)<=0 then 'out_of_stock'::public.listing_status else status end,updated_at=now() where id=v_line.listing_id;
  insert into public.orders(checkout_id,shop_id,subtotal,status) values(v_checkout,v_listing.shop_id,v_listing.price*v_line.quantity,'pending')
   on conflict(checkout_id,shop_id) do update set subtotal=public.orders.subtotal+excluded.subtotal returning id into v_order_id;
  insert into public.deliveries(order_id,status,delivery_snapshot) values(v_order_id,'unassigned',jsonb_build_object('recipient_name',v_address.recipient_name,'phone',v_address.phone,'district',v_address.district,'village',v_address.village,'address_line',v_address.address_line,'landmark',v_address.landmark,'delivery_instructions',v_address.delivery_instructions)) on conflict(order_id) do nothing;
  select coalesce((select pt.name from public.product_translations pt where pt.product_id=v_listing.product_id and pt.locale=p_locale limit 1),(select pt.name from public.product_translations pt where pt.product_id=v_listing.product_id and pt.locale='en' limit 1),'Product') into v_product_name;
  insert into public.order_items(order_id,listing_id,product_id,product_name_snapshot,unit_snapshot,unit_price,quantity,line_total) values(v_order_id,v_listing.id,v_listing.product_id,v_product_name,v_listing.unit,v_listing.price,v_line.quantity,v_listing.price*v_line.quantity);
  insert into public.order_events(checkout_id,order_id,actor_id,event_type,to_status,note) values(v_checkout,v_order_id,v_customer,'order_placed','pending','Customer placed a COD order.');
 end loop;
 return v_checkout;
end; $$;
revoke all on function public.create_customer_checkout(uuid,uuid,jsonb,text,text) from public,anon;
grant execute on function public.create_customer_checkout(uuid,uuid,jsonb,text,text) to authenticated;