-- Permit PostgREST upsert to update the unique listing identity only within RLS-scoped shops.
grant update (shop_id, product_id, price, unit, stock_quantity, is_available, status)
  on public.shop_listings to authenticated;
