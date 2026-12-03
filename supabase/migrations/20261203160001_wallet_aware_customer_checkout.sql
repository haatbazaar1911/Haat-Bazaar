CREATE OR REPLACE FUNCTION private.create_customer_checkout(p_market_id uuid, p_address_id uuid, p_items jsonb, p_customer_note text DEFAULT NULL::text, p_locale text DEFAULT 'hi'::text, p_wallet_redeem numeric DEFAULT 0)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
  v_wallet_balance numeric(12,2) := 0;
begin
  if v_customer is null then raise exception 'Please sign in before placing an order.'; end if;
  if not exists (
    select 1 from auth.users
    where id = v_customer and email_confirmed_at is not null
  ) then
    raise exception 'Please verify your email before placing an order.';
  end if;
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
    select listing_id, sum(quantity)::numeric(12,3) as quantity,
           min(expected_price)::numeric(12,2) as expected_price,
           count(distinct expected_price) as price_count
    from jsonb_to_recordset(p_items) as x(listing_id uuid, quantity numeric, expected_price numeric)
    group by listing_id
  loop
    if v_line.listing_id is null or v_line.quantity is null or v_line.expected_price is null
       or v_line.price_count <> 1 or v_line.quantity <= 0 or v_line.quantity > 1000 then
      raise exception 'Invalid item quantity.';
    end if;
    select * into v_listing from public.shop_listings l where l.id=v_line.listing_id for update;
    if not found then raise exception 'One of your selected products is no longer available.'; end if;
    select * into v_shop from public.shops s where s.id=v_listing.shop_id;
    if v_shop.market_id <> p_market_id or v_shop.status <> 'approved' or not v_shop.is_open
       or v_listing.status <> 'active' or not v_listing.is_available or v_listing.stock_quantity < v_line.quantity then
      raise exception 'One of your selected products is no longer available.';
    end if;
    if v_listing.price <> v_line.expected_price then raise exception 'A product price changed. Please refresh your cart.'; end if;
    if not exists(select 1 from public.catalogue_products p where p.id=v_listing.product_id and p.is_active) then
      raise exception 'One of your selected catalogue products is unavailable.';
    end if;
    v_subtotal := v_subtotal + round(v_listing.price * v_line.quantity, 2);
  end loop;
  perform 1 from public.profiles where id=v_customer for update;
  select greatest(coalesce(sum(amount),0),0)::numeric(12,2) into v_wallet_balance from public.wallet_transactions where user_id=v_customer;
  if coalesce(p_wallet_redeem,0)<0 or round(coalesce(p_wallet_redeem,0),2)<>coalesce(p_wallet_redeem,0) then raise exception 'Invalid Haat Bazaar Coins redemption amount.'; end if;
  if coalesce(p_wallet_redeem,0)>floor(v_subtotal*0.08*100)/100 then raise exception 'You can use Haat Bazaar Coins up to 8%% of the order value.'; end if;
  if coalesce(p_wallet_redeem,0)>v_wallet_balance then raise exception 'Your Haat Bazaar Coins balance is not enough.'; end if;
  v_total:=v_subtotal-coalesce(p_wallet_redeem,0)+25;
  insert into public.checkouts(
    customer_id,market_id,address_id,delivery_snapshot,subtotal,wallet_discount,delivery_charge,total_amount,
    payment_method,payment_status,status,customer_note
  ) values(
    v_customer,p_market_id,p_address_id,v_delivery_snapshot,v_subtotal,coalesce(p_wallet_redeem,0),25,v_total,
    'cod','pending','placed',nullif(trim(coalesce(p_customer_note,'')),'')
  ) returning id into v_checkout;
  for v_line in
    select listing_id, sum(quantity)::numeric(12,3) as quantity,
           min(expected_price)::numeric(12,2) as expected_price,
           count(distinct expected_price) as price_count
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
    update public.shop_listings
      set stock_quantity = stock_quantity - v_line.quantity,
          status = case when stock_quantity - v_line.quantity <= 0 then 'out_of_stock'::public.listing_status else status end,
          is_available = case when stock_quantity - v_line.quantity <= 0 then false else is_available end
      where id = v_listing.id;
    insert into public.order_events(checkout_id,order_id,actor_id,event_type,to_status,note)
      values(v_checkout,v_order_id,v_customer,'order_placed','pending','Customer placed a COD order; delivery to be coordinated by Haat Bazaar admin.');
  end loop;
  if coalesce(p_wallet_redeem,0)>0 then
    insert into public.wallet_transactions(user_id,amount,transaction_type,description,reference_key,checkout_id)
    values(v_customer,-p_wallet_redeem,'redemption','Haat Bazaar Coins used on checkout','checkout:'||v_checkout::text,v_checkout);
  end if;
  return v_checkout;
end;
$function$;

CREATE OR REPLACE FUNCTION public.create_customer_checkout(p_market_id uuid, p_address_id uuid, p_items jsonb, p_customer_note text DEFAULT NULL::text, p_locale text DEFAULT 'hi'::text, p_wallet_redeem numeric DEFAULT 0)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null then
    raise exception 'Please sign in before placing an order.';
  end if;

  -- Email confirmation is checked inside the private SECURITY DEFINER
  -- implementation, which can safely read auth.users. Do not query auth.users
  -- here using the caller's authenticated role.
  return private.create_customer_checkout(
    p_market_id,
    p_address_id,
    p_items,
    p_customer_note,
    p_locale,
    p_wallet_redeem
  );
end;
$function$;

revoke all on function private.create_customer_checkout(uuid,uuid,jsonb,text,text,numeric) from public,anon;
grant execute on function private.create_customer_checkout(uuid,uuid,jsonb,text,text,numeric) to authenticated;
revoke all on function public.create_customer_checkout(uuid,uuid,jsonb,text,text,numeric) from public,anon;
grant execute on function public.create_customer_checkout(uuid,uuid,jsonb,text,text,numeric) to authenticated;
