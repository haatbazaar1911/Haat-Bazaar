-- Switch shop listings to availability-only inventory controls.
-- stock_quantity remains for backwards compatibility but is no longer shown to
-- merchants or customers and is not decremented during checkout.
create or replace function private.create_customer_checkout(
  p_market_id uuid,
  p_address_id uuid,
  p_items jsonb,
  p_customer_note text default null,
  p_locale text default 'hi'
) returns uuid
language plpgsql
security definer
set search_path to 'public','pg_temp'
as $function$
declare
  v_customer uuid := auth.uid();
  v_address public.customer_addresses%rowtype;
  v_checkout uuid;
  v_line record;
  v_order_id uuid;
  v_subtotal numeric(12,2) := 0;
  v_total numeric(12,2);
  v_listing public.shop_listings%rowtype;
  v_shop public.shops%rowtype;
  v_product_name text;
  v_count integer;
  v_delivery_snapshot jsonb;
begin
  if v_customer is null then raise exception 'Please sign in before placing an order.'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'Cart items must be a list.'; end if;
  select count(*) into v_count from jsonb_to_recordset(p_items) as x(listing_id uuid, quantity numeric, expected_price numeric);
  if v_count < 1 or v_count > 50 then raise exception 'Your cart must contain between 1 and 50 items.'; end if;
  if not exists(select 1 from public.markets where id=p_market_id and is_active) then raise exception 'Selected market is not active.'; end if;
  select * into v_address from public.customer_addresses where id=p_address_id and customer_id=v_customer;
  if not found then raise exception 'Please select one of your saved delivery addresses.'; end if;
  if v_address.market_id is not null and v_address.market_id <> p_market_id then raise exception 'Delivery address and selected market do not match.'; end if;
  v_delivery_snapshot := jsonb_build_object(
    'recipient_name',v_address.recipient_name,'phone',v_address.phone,'district',v_address.district,
    'village',v_address.village,'address_line',v_address.address_line,'landmark',v_address.landmark,
    'delivery_instructions',v_address.delivery_instructions
  );
  for v_line in
    select listing_id, sum(quantity)::numeric(12,3) as quantity, min(expected_price)::numeric(12,2) as expected_price, count(distinct expected_price) as price_count
    from jsonb_to_recordset(p_items) as x(listing_id uuid, quantity numeric, expected_price numeric)
    group by listing_id
  loop
    if v_line.listing_id is null or v_line.quantity is null or v_line.expected_price is null or v_line.price_count <> 1 or v_line.quantity <= 0 or v_line.quantity > 1000 then raise exception 'Invalid item quantity.'; end if;
    select * into v_listing from public.shop_listings l where l.id=v_line.listing_id for update;
    if not found then raise exception 'One of your selected products is no longer available.'; end if;
    select * into v_shop from public.shops s where s.id=v_listing.shop_id;
    if v_shop.market_id <> p_market_id or v_shop.status <> 'approved' or not v_shop.is_open
       or v_listing.status <> 'active' or not v_listing.is_available then
      raise exception 'One of your selected products is no longer available.';
    end if;
    if v_listing.price <> v_line.expected_price then raise exception 'A product price changed. Please refresh your cart.'; end if;
    if not exists(select 1 from public.catalogue_products p where p.id=v_listing.product_id and p.is_active) then raise exception 'One of your selected catalogue products is unavailable.'; end if;
    v_subtotal := v_subtotal + round(v_listing.price * v_line.quantity, 2);
  end loop;
  v_total := v_subtotal + 25;
  insert into public.checkouts(
    customer_id,market_id,address_id,delivery_snapshot,subtotal,delivery_charge,total_amount,
    payment_method,payment_status,status,customer_note
  ) values(
    v_customer,p_market_id,p_address_id,v_delivery_snapshot,v_subtotal,25,v_total,
    'cod','pending','placed',nullif(trim(coalesce(p_customer_note,'')),'')
  ) returning id into v_checkout;
  for v_line in
    select listing_id, sum(quantity)::numeric(12,3) as quantity, min(expected_price)::numeric(12,2) as expected_price, count(distinct expected_price) as price_count
    from jsonb_to_recordset(p_items) as x(listing_id uuid, quantity numeric, expected_price numeric)
    group by listing_id
  loop
    select * into v_listing from public.shop_listings l where l.id=v_line.listing_id for update;
    insert into public.orders(checkout_id,shop_id,subtotal,status)
      values(v_checkout,v_listing.shop_id,round(v_listing.price*v_line.quantity,2),'pending')
      on conflict(checkout_id,shop_id)
      do update set subtotal=public.orders.subtotal+excluded.subtotal
      returning id into v_order_id;
    insert into public.deliveries(order_id,status,delivery_snapshot)
      values(v_order_id,'unassigned',v_delivery_snapshot)
      on conflict(order_id) do nothing;
    select coalesce(
      (select pt.name from public.product_translations pt where pt.product_id=v_listing.product_id and pt.locale=p_locale limit 1),
      (select pt.name from public.product_translations pt where pt.product_id=v_listing.product_id and pt.locale='en' limit 1),
      'Product'
    ) into v_product_name;
    insert into public.order_items(
      order_id,listing_id,product_id,product_name_snapshot,unit_snapshot,unit_price,quantity,line_total
    ) values(
      v_order_id,v_listing.id,v_listing.product_id,v_product_name,v_listing.unit,
      v_listing.price,v_line.quantity,round(v_listing.price*v_line.quantity,2)
    );
    insert into public.order_events(checkout_id,order_id,actor_id,event_type,to_status,note)
      values(v_checkout,v_order_id,v_customer,'order_placed','pending','Customer placed a COD order.');
  end loop;
  return v_checkout;
end;
$function$;

create or replace function private.admin_set_listing_status(p_listing_id uuid, p_status public.listing_status)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare v_listing public.shop_listings%rowtype;
begin
 if not public.is_admin() then raise exception 'Admin access required.' using errcode='42501'; end if;
 if p_status not in ('active','paused','suspended','out_of_stock') then raise exception 'Invalid listing status.'; end if;
 select * into v_listing from public.shop_listings where id=p_listing_id for update;
 if not found then raise exception 'Listing not found.'; end if;
 update public.shop_listings set status=p_status,is_available=(p_status='active'),updated_at=now() where id=p_listing_id;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,before_data,after_data)
 values(auth.uid(),'listing_status_changed','shop_listing',p_listing_id,
  jsonb_build_object('status',v_listing.status,'is_available',v_listing.is_available),
  jsonb_build_object('status',p_status,'is_available',(p_status='active')));
end;
$function$;

-- Correct medical visit request authorization with a private, non-exposed lookup helper.
create or replace function private.is_valid_medical_shop(p_shop_id uuid,p_market_id uuid)
returns boolean language sql stable security definer set search_path to ''
as $function$
 select exists(select 1 from public.shops s where s.id=p_shop_id and s.market_id=p_market_id
  and s.is_medical_shop and s.doctor_visit_available and s.status='approved')
$function$;
grant execute on function private.is_valid_medical_shop(uuid,uuid) to authenticated;
drop policy if exists "Customers create their own medical visit requests" on public.medical_visit_requests;
create policy "Customers create their own medical visit requests" on public.medical_visit_requests
for insert to authenticated with check (customer_id=(select auth.uid()) and private.is_valid_medical_shop(shop_id,market_id));

drop policy if exists "shop members update non-suspended listings" on public.shop_listings;
create policy "shop members update their own listings" on public.shop_listings
for update to authenticated using ((select is_admin()) or (select is_shop_member(shop_listings.shop_id)))
with check ((select is_admin()) or (select is_shop_member(shop_listings.shop_id)));

create or replace function private.admin_assign_shop_member(p_shop_id uuid,p_user_id uuid,p_membership_role text default 'owner')
returns void language plpgsql security definer set search_path to ''
as $function$
begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 if p_membership_role not in ('owner','manager','staff') then raise exception 'Invalid membership role'; end if;
 if not exists(select 1 from public.shops where id=p_shop_id) then raise exception 'Shop not found'; end if;
 if not exists(select 1 from public.profiles where id=p_user_id) then raise exception 'User profile not found'; end if;
 insert into public.shop_members(shop_id,user_id,membership_role) values(p_shop_id,p_user_id,p_membership_role)
 on conflict(shop_id,user_id) do update set membership_role=excluded.membership_role;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data)
 values(auth.uid(),'shop_member_assigned','shop',p_shop_id,jsonb_build_object('user_id',p_user_id,'membership_role',p_membership_role));
end;
$function$;
create or replace function public.admin_assign_shop_member(p_shop_id uuid,p_user_id uuid,p_membership_role text default 'owner')
returns void language sql set search_path to ''
as $function$ select private.admin_assign_shop_member(p_shop_id,p_user_id,p_membership_role) $function$;
grant execute on function public.admin_assign_shop_member(uuid,uuid,text) to authenticated;

-- Enforce availability-only inventory model consistently for all checkout paths.
create or replace function private.is_valid_medical_shop(p_shop_id uuid,p_market_id uuid)
returns boolean language sql stable security definer set search_path to ''
as $function$
 select exists(select 1 from public.shops s where s.id=p_shop_id and s.market_id=p_market_id
  and s.is_medical_shop and s.doctor_visit_available and s.status='approved')
$function$;
grant execute on function private.is_valid_medical_shop(uuid,uuid) to authenticated;
drop policy if exists "Customers create their own medical visit requests" on public.medical_visit_requests;
create policy "Customers create their own medical visit requests" on public.medical_visit_requests
for insert to authenticated with check (customer_id=(select auth.uid()) and private.is_valid_medical_shop(shop_id,market_id));

drop policy if exists "shop members update non-suspended listings" on public.shop_listings;
create policy "shop members update their own listings" on public.shop_listings
for update to authenticated using ((select is_admin()) or (select is_shop_member(shop_listings.shop_id)))
with check ((select is_admin()) or (select is_shop_member(shop_listings.shop_id)));

create or replace function private.admin_assign_shop_member(p_shop_id uuid,p_user_id uuid,p_membership_role text default 'owner')
returns void language plpgsql security definer set search_path to ''
as $function$
begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 if p_membership_role not in ('owner','manager','staff') then raise exception 'Invalid membership role'; end if;
 if not exists(select 1 from public.shops where id=p_shop_id) then raise exception 'Shop not found'; end if;
 if not exists(select 1 from public.profiles where id=p_user_id) then raise exception 'User profile not found'; end if;
 insert into public.shop_members(shop_id,user_id,membership_role) values(p_shop_id,p_user_id,p_membership_role)
 on conflict(shop_id,user_id) do update set membership_role=excluded.membership_role;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data)
 values(auth.uid(),'shop_member_assigned','shop',p_shop_id,jsonb_build_object('user_id',p_user_id,'membership_role',p_membership_role));
end;
$function$;
create or replace function public.admin_assign_shop_member(p_shop_id uuid,p_user_id uuid,p_membership_role text default 'owner')
returns void language sql set search_path to ''
as $function$ select private.admin_assign_shop_member(p_shop_id,p_user_id,p_membership_role) $function$;
grant execute on function public.admin_assign_shop_member(uuid,uuid,text) to authenticated;

-- Bootstrap the explicitly designated first administrator after email ownership
-- has been verified by Supabase Auth. No unverified email can receive admin.
create or replace function private.bootstrap_haat_bazaar_admin()
returns trigger language plpgsql security definer set search_path to ''
as $function$
begin
 if lower(coalesce(new.email,''))='vinu.singh1911@gmail.com'
    and new.email_confirmed_at is not null
    and coalesce(new.raw_app_meta_data->>'role','')<>'admin' then
   update auth.users
      set raw_app_meta_data=coalesce(raw_app_meta_data,'{}'::jsonb)||jsonb_build_object('role','admin')
    where id=new.id;
   insert into public.profiles(id,full_name,role)
   values(new.id,coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''),''),'admin')
   on conflict(id) do update set role='admin',updated_at=now();
 end if;
 return new;
end;
$function$;
drop trigger if exists haat_bazaar_bootstrap_admin on auth.users;
create trigger haat_bazaar_bootstrap_admin
after insert or update on auth.users
for each row execute function private.bootstrap_haat_bazaar_admin();
