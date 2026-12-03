-- Haat Bazaar pilot hardening: immutable authorization fields, least-privilege RPCs,
-- and public-schema protection.
revoke create on schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
revoke insert, update on public.profiles from authenticated;
grant insert (id, full_name, phone, preferred_language) on public.profiles to authenticated;
grant update (full_name, phone, preferred_language) on public.profiles to authenticated;
revoke insert, update, delete on public.shop_listings from authenticated;
grant insert (shop_id, product_id, price, unit, stock_quantity, is_available, status) on public.shop_listings to authenticated;
grant update (price, unit, stock_quantity, is_available, status) on public.shop_listings to authenticated;
revoke update on public.product_submissions from authenticated;
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke insert on public.shops from authenticated;
alter table public.order_items drop constraint if exists order_items_check;
alter table public.order_items add constraint order_items_check check (line_total = round(unit_price * quantity, 2));
do $$ declare f record; begin
  for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef
  loop execute format('revoke execute on function %s from public, anon', f.signature); end loop;
end $$;
grant execute on function public.admin_assign_delivery(uuid, uuid) to authenticated;
grant execute on function public.admin_create_catalogue_product(text, text, text, uuid, text) to authenticated;
grant execute on function public.admin_create_category(text, text, text) to authenticated;
grant execute on function public.admin_create_market(text, text, text) to authenticated;
grant execute on function public.admin_list_profiles() to authenticated;
grant execute on function public.admin_list_shops() to authenticated;
grant execute on function public.admin_review_product_submission(uuid, public.submission_status, text) to authenticated;
grant execute on function public.admin_review_shop(uuid, public.shop_status, text) to authenticated;
grant execute on function public.admin_set_profile_role(uuid, text) to authenticated;
grant execute on function public.create_customer_checkout(uuid, uuid, jsonb, text, text) to authenticated;
grant execute on function public.partner_update_delivery(uuid, text, text, numeric) to authenticated;
grant execute on function public.shop_update_order(uuid, public.order_status, text) to authenticated;
grant execute on function public.submit_shop_application(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_shop_member(uuid) to authenticated;
grant execute on function public.is_assigned_delivery_partner(uuid) to authenticated;
