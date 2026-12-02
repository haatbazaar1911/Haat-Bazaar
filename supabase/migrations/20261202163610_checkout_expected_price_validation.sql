-- Reject a checkout when a product price has changed since the customer loaded their cart.
do $$
declare v_definition text;
begin
  v_definition := pg_get_functiondef('private.create_customer_checkout(uuid,uuid,jsonb,text,text)'::regprocedure);
  v_definition := replace(v_definition,'as x(listing_id uuid, quantity numeric)','as x(listing_id uuid, quantity numeric, expected_price numeric)');
  v_definition := replace(v_definition,'select listing_id, sum(quantity)::numeric(12,3) as quantity','select listing_id, sum(quantity)::numeric(12,3) as quantity, min(expected_price)::numeric(12,2) as expected_price, count(distinct expected_price) as price_count');
  v_definition := replace(v_definition,'if v_line.listing_id is null or v_line.quantity is null','if v_line.listing_id is null or v_line.quantity is null or v_line.expected_price is null or v_line.price_count <> 1');
  v_definition := replace(v_definition,
    'if not found then
      raise exception ''One of your selected products is no longer available.'';
    end if;',
    'if not found then
      raise exception ''One of your selected products is no longer available.'';
    end if;
    if v_listing.price <> v_line.expected_price then
      raise exception ''A product price changed. Refresh your cart and try again.'';
    end if;');
  if position('expected_price' in v_definition)=0 or position('price_count' in v_definition)=0 then
    raise exception 'Checkout price validation rewrite did not complete.';
  end if;
  execute v_definition;
end $$;
