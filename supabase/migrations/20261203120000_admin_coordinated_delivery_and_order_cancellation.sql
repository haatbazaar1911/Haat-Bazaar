-- Haat Bazaar: admin-coordinated delivery, order cancellation, and public catalogue RLS helper
create or replace function public.is_shop_member(target_shop uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select auth.uid() is not null and exists (
    select 1 from public.shop_members sm
    where sm.shop_id = target_shop and sm.user_id = auth.uid()
  );
$function$;
revoke all on function public.is_shop_member(uuid) from public;
grant execute on function public.is_shop_member(uuid) to anon, authenticated;

create or replace function private.create_customer_checkout(
  p_market_id uuid, p_address_id uuid, p_items jsonb,
  p_customer_note text default null, p_locale text default 'hi'
)
returns uuid language plpgsql security definer set search_path = 'public', 'pg_temp'
as $function$
declare
  v_customer uuid := auth.uid();
  v_address public.customer_addresses%rowtype;
  v_checkout uuid;
  v_line record;
  v_order_id uuid;
  v_subtotal numeric(12,2) := 0;
  v_listing public.shop_listings%rowtype;
  v_shop public.shops%rowtype;
  v_product_name text;
  v_count integer;
  v_delivery_snapshot jsonb;
begin
  if v_customer is null then raise exception 'Please sign in before placing an order.'; end if;
  if not exists(select 1 from auth.users where id=v_customer and email_confirmed_at is not null) then
    raise exception 'Please verify your email before placing an order.';
  end if;
  if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Cart items must be a list.'; end if;
  select count(*) into v_count from jsonb_to_recordset(p_items) as x(listing_id uuid,quantity numeric,expected_price numeric);
  if v_count<1 or v_count>50 then raise exception 'Your cart must contain between 1 and 50 items.'; end if;
  if not exists(select 1 from public.markets where id=p_market_id and is_active) then raise exception 'Selected market is not active.'; end if;
  select * into v_address from public.customer_addresses where id=p_address_id and customer_id=v_customer;
  if not found then raise exception 'Please select one of your saved delivery addresses.'; end if;
  if v_address.market_id is not null and v_address.market_id<>p_market_id then raise exception 'Delivery address and selected market do not match.'; end if;
  v_delivery_snapshot:=jsonb_build_object('recipient_name',v_address.recipient_name,'phone',v_address.phone,'district',v_address.district,'village',v_address.village,'address_line',v_address.address_line,'landmark',v_address.landmark,'delivery_instructions',v_address.delivery_instructions);
  for v_line in
    select listing_id,sum(quantity)::numeric(12,3) quantity,min(expected_price)::numeric(12,2) expected_price,count(distinct expected_price) price_count
    from jsonb_to_recordset(p_items) as x(listing_id uuid,quantity numeric,expected_price numeric) group by listing_id
  loop
    if v_line.listing_id is null or v_line.quantity is null or v_line.expected_price is null or v_line.price_count<>1 or v_line.quantity<=0 or v_line.quantity>1000 then raise exception 'Invalid item quantity.'; end if;
    select * into v_listing from public.shop_listings l where l.id=v_line.listing_id for update;
    if not found then raise exception 'One of your selected products is no longer available.'; end if;
    select * into v_shop from public.shops s where s.id=v_listing.shop_id;
    if v_shop.market_id<>p_market_id or v_shop.status<>'approved' or not v_shop.is_open or v_listing.status<>'active' or not v_listing.is_available or v_listing.stock_quantity<v_line.quantity then raise exception 'One of your selected products is no longer available.'; end if;
    if v_listing.price<>v_line.expected_price then raise exception 'A product price changed. Please refresh your cart.'; end if;
    if not exists(select 1 from public.catalogue_products p where p.id=v_listing.product_id and p.is_active) then raise exception 'One of your selected catalogue products is unavailable.'; end if;
    v_subtotal:=v_subtotal+round(v_listing.price*v_line.quantity,2);
  end loop;
  insert into public.checkouts(customer_id,market_id,address_id,delivery_snapshot,subtotal,delivery_charge,total_amount,payment_method,payment_status,status,customer_note)
  values(v_customer,p_market_id,p_address_id,v_delivery_snapshot,v_subtotal,25,v_subtotal+25,'cod','pending','placed',nullif(trim(coalesce(p_customer_note,'')),'')) returning id into v_checkout;
  for v_line in
    select listing_id,sum(quantity)::numeric(12,3) quantity,min(expected_price)::numeric(12,2) expected_price,count(distinct expected_price) price_count
    from jsonb_to_recordset(p_items) as x(listing_id uuid,quantity numeric,expected_price numeric) group by listing_id
  loop
    select * into v_listing from public.shop_listings l where l.id=v_line.listing_id for update;
    insert into public.orders(checkout_id,shop_id,subtotal,status) values(v_checkout,v_listing.shop_id,round(v_listing.price*v_line.quantity,2),'pending')
    on conflict(checkout_id,shop_id) do update set subtotal=public.orders.subtotal+excluded.subtotal returning id into v_order_id;
    insert into public.deliveries(order_id,status,delivery_snapshot) values(v_order_id,'unassigned',v_delivery_snapshot) on conflict(order_id) do nothing;
    select coalesce((select pt.name from public.product_translations pt where pt.product_id=v_listing.product_id and pt.locale=p_locale limit 1),(select pt.name from public.product_translations pt where pt.product_id=v_listing.product_id and pt.locale='en' limit 1),'Product') into v_product_name;
    insert into public.order_items(order_id,listing_id,product_id,product_name_snapshot,unit_snapshot,unit_price,quantity,line_total)
    values(v_order_id,v_listing.id,v_listing.product_id,v_product_name,v_listing.unit,v_listing.price,v_line.quantity,round(v_listing.price*v_line.quantity,2));
    insert into public.order_events(checkout_id,order_id,actor_id,event_type,to_status,note)
    values(v_checkout,v_order_id,v_customer,'order_placed','pending','Customer placed a COD order; delivery to be coordinated by Haat Bazaar admin.');
  end loop;
  return v_checkout;
end;
$function$;

create or replace function private.admin_set_market_active(p_market_id uuid,p_is_active boolean)
returns void language plpgsql security definer set search_path = ''
as $function$
declare v_market public.markets%rowtype;
begin
  if not public.is_admin() then raise exception 'Admin access required.' using errcode='42501'; end if;
  select * into v_market from public.markets where id=p_market_id for update;
  if not found then raise exception 'Market not found.'; end if;
  if p_is_active and not exists(
    select 1 from public.shops s join public.shop_listings l on l.shop_id=s.id
    where s.market_id=p_market_id and s.status='approved' and s.is_open and l.status='active' and l.is_available and l.stock_quantity>0
  ) then raise exception 'At least one approved, open shop with an in-stock active listing is required before opening this locality.'; end if;
  update public.markets set is_active=p_is_active where id=p_market_id;
  insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,before_data,after_data)
  values(auth.uid(),'market_active_changed','market',p_market_id,jsonb_build_object('is_active',v_market.is_active),jsonb_build_object('is_active',p_is_active));
end;
$function$;

create or replace function private.admin_cancel_order(p_order_id uuid,p_note text default null)
returns void language plpgsql security definer set search_path = ''
as $function$
declare v_order public.orders%rowtype; v_note text:=nullif(trim(coalesce(p_note,'')),'');
begin
  if not public.is_admin() then raise exception 'Admin access required.' using errcode='42501'; end if;
  select o.* into v_order from public.orders o where o.id=p_order_id for update;
  if not found then raise exception 'Order not found.'; end if;
  if v_order.status in ('delivered','cancelled','rejected') then raise exception 'This order can no longer be cancelled.'; end if;
  update public.orders set status='cancelled',shop_note=coalesce(v_note,shop_note) where id=p_order_id;
  update public.deliveries set status='failed',delivery_note=coalesce(v_note,'Cancelled by Haat Bazaar admin') where order_id=p_order_id and status<>'delivered';
  insert into public.order_events(checkout_id,order_id,actor_id,event_type,from_status,to_status,note)
  values(v_order.checkout_id,p_order_id,auth.uid(),'admin_cancelled',v_order.status::text,'cancelled',coalesce(v_note,'Order cancelled by Haat Bazaar admin after delivery coordination review.'));
  insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,before_data,after_data)
  values(auth.uid(),'order_cancelled','order',p_order_id,jsonb_build_object('status',v_order.status,'checkout_id',v_order.checkout_id),jsonb_build_object('status','cancelled','note',v_note));
end;
$function$;

create or replace function public.admin_cancel_order(p_order_id uuid,p_note text default null)
returns void language sql security definer set search_path = ''
as $function$ select private.admin_cancel_order(p_order_id,p_note); $function$;
revoke all on function public.admin_cancel_order(uuid,text) from public,anon;
grant execute on function public.admin_cancel_order(uuid,text) to authenticated;
