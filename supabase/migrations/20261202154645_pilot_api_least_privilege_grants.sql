-- Applied to the Haat Bazaar development project on 2026-12-02.
-- Keep this migration in sync with the hosted database migration history.

grant usage on schema public to anon, authenticated;
revoke all privileges on all tables in schema public from anon, authenticated;

grant select on public.markets, public.market_translations,
  public.categories, public.category_translations,
  public.catalogue_products, public.product_translations,
  public.shop_listings to anon, authenticated;
grant select (id, market_id, name, slug, description, status, is_open)
  on public.shops to anon;
grant select on public.shops to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.shops to authenticated;
grant select on public.shop_members to authenticated;
grant select, insert, update, delete on public.shop_listings to authenticated;
grant select, insert, update on public.product_submissions to authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;
grant select on public.checkouts, public.orders, public.order_items,
  public.deliveries, public.order_events, public.notifications,
  public.admin_audit_logs to authenticated;
grant update on public.notifications to authenticated;

revoke insert, update, delete on public.checkouts from authenticated;
revoke insert, update, delete on public.orders from authenticated;
revoke insert, update, delete on public.order_items from authenticated;
revoke insert, update, delete on public.deliveries from authenticated;
revoke insert, update, delete on public.order_events from authenticated;
revoke insert, update, delete on public.admin_audit_logs from authenticated;

revoke all privileges on public.checkouts, public.orders, public.order_items,
  public.deliveries, public.order_events, public.customer_addresses,
  public.profiles, public.shop_members, public.product_submissions,
  public.notifications, public.admin_audit_logs from anon;

drop policy if exists "customer creates checkout" on public.checkouts;
drop policy if exists "shop member order status update" on public.orders;
drop policy if exists "assigned partner updates delivery" on public.deliveries;
drop policy if exists "admin writes order events" on public.order_events;

revoke execute on function public.admin_review_product_submission(uuid, public.submission_status, text) from public, anon;
revoke execute on function public.admin_review_shop(uuid, public.shop_status, text) from public, anon;
revoke execute on function public.partner_update_delivery(uuid, text, text, numeric) from public, anon;
revoke execute on function public.shop_update_order(uuid, public.order_status, text) from public, anon;
grant execute on function public.admin_review_product_submission(uuid, public.submission_status, text) to authenticated;
grant execute on function public.admin_review_shop(uuid, public.shop_status, text) to authenticated;
grant execute on function public.partner_update_delivery(uuid, text, text, numeric) to authenticated;
grant execute on function public.shop_update_order(uuid, public.order_status, text) to authenticated;
