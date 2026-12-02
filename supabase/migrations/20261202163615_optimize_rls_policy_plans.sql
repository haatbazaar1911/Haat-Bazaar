-- RLS policy tuning: initplan auth lookups and one read policy per table/action.
drop policy if exists "profiles read self or admin" on public.profiles;
create policy "profiles read self or admin" on public.profiles for select to authenticated using (id=(select auth.uid()) or (select public.is_admin()));
drop policy if exists "profiles update self" on public.profiles;
create policy "profiles update self" on public.profiles for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));
drop policy if exists "profiles insert self" on public.profiles;
create policy "profiles insert self" on public.profiles for insert to authenticated with check (id=(select auth.uid()));

drop policy if exists "active markets are public" on public.markets;
drop policy if exists "market admin all" on public.markets;
create policy "active markets are public" on public.markets for select to anon,authenticated using (is_active or (select public.is_admin()));
drop policy if exists "market translations public" on public.market_translations;
drop policy if exists "market translations admin all" on public.market_translations;
create policy "market translations public" on public.market_translations for select to anon,authenticated using (exists(select 1 from public.markets m where m.id=market_id and m.is_active) or (select public.is_admin()));

drop policy if exists "shops visible to market or owner" on public.shops;
drop policy if exists "shop admin manage" on public.shops;
drop policy if exists "customer shop applications" on public.shops;
create policy "shops visible to market or owner" on public.shops for select to anon,authenticated
using (status='approved' or created_by=(select auth.uid()) or (select public.is_admin()) or (select public.is_shop_member(id)));

drop policy if exists "users see own memberships" on public.shop_members;
drop policy if exists "shop membership admin manage" on public.shop_members;
create policy "users see own memberships" on public.shop_members for select to authenticated using (user_id=(select auth.uid()) or (select public.is_admin()));

drop policy if exists "active categories public" on public.categories;
drop policy if exists "categories admin all" on public.categories;
create policy "active categories public" on public.categories for select to anon,authenticated using (is_active or (select public.is_admin()));
drop policy if exists "category translations public" on public.category_translations;
drop policy if exists "category translations admin all" on public.category_translations;
create policy "category translations public" on public.category_translations for select to anon,authenticated
using (exists(select 1 from public.categories c where c.id=category_id and c.is_active) or (select public.is_admin()));

drop policy if exists "active catalogue public" on public.catalogue_products;
drop policy if exists "catalogue admin all" on public.catalogue_products;
create policy "active catalogue public" on public.catalogue_products for select to anon,authenticated using (is_active or (select public.is_admin()));
drop policy if exists "product translations public" on public.product_translations;
drop policy if exists "product translations admin all" on public.product_translations;
create policy "product translations public" on public.product_translations for select to anon,authenticated
using (exists(select 1 from public.catalogue_products p where p.id=product_id and p.is_active) or (select public.is_admin()));

drop policy if exists "available listings public" on public.shop_listings;
drop policy if exists "shop members manage own listings" on public.shop_listings;
create policy "available listings public" on public.shop_listings for select to anon,authenticated
using ((status='active' and is_available and exists(select 1 from public.shops s where s.id=shop_id and s.status='approved' and s.is_open)) or (select public.is_admin()) or (select public.is_shop_member(shop_id)));
create policy "shop members insert own listings" on public.shop_listings for insert to authenticated with check ((select public.is_shop_member(shop_id)));
create policy "shop members update own listings" on public.shop_listings for update to authenticated using ((select public.is_shop_member(shop_id))) with check ((select public.is_shop_member(shop_id)));

drop policy if exists "submissions visible to submitter shop and admin" on public.product_submissions;
drop policy if exists "shop members submit products" on public.product_submissions;
drop policy if exists "admins review submissions" on public.product_submissions;
create policy "submissions visible to submitter shop and admin" on public.product_submissions for select to authenticated
using (submitted_by=(select auth.uid()) or (select public.is_admin()) or (select public.is_shop_member(shop_id)));
create policy "shop members submit products" on public.product_submissions for insert to authenticated
with check (submitted_by=(select auth.uid()) and (select public.is_shop_member(shop_id)));

drop policy if exists "addresses owner only" on public.customer_addresses;
create policy "addresses owner only" on public.customer_addresses for all to authenticated
using (customer_id=(select auth.uid()) or (select public.is_admin()))
with check (customer_id=(select auth.uid()) or (select public.is_admin()));

drop policy if exists "checkout customer or admin" on public.checkouts;
create policy "checkout customer or admin" on public.checkouts for select to authenticated
using (customer_id=(select auth.uid()) or (select public.is_admin()));

drop policy if exists "orders customer shop member or admin" on public.orders;
drop policy if exists "orders assigned delivery partner" on public.orders;
create policy "orders customer shop member partner or admin" on public.orders for select to authenticated
using ((select public.is_admin())
or exists(select 1 from public.checkouts c where c.id=checkout_id and c.customer_id=(select auth.uid()))
or (select public.is_shop_member(shop_id))
or exists(select 1 from public.deliveries d where d.order_id=orders.id and d.partner_id=(select auth.uid())));

drop policy if exists "order items customer shop member or admin" on public.order_items;
drop policy if exists "order items assigned delivery partner" on public.order_items;
create policy "order items customer shop member partner or admin" on public.order_items for select to authenticated
using ((select public.is_admin())
or (select public.is_shop_member((select o.shop_id from public.orders o where o.id=order_items.order_id)))
or exists(select 1 from public.orders o join public.checkouts c on c.id=o.checkout_id where o.id=order_items.order_id and c.customer_id=(select auth.uid()))
or exists(select 1 from public.orders o join public.deliveries d on d.order_id=o.id where o.id=order_items.order_id and d.partner_id=(select auth.uid())));

drop policy if exists "delivery assigned partner or admin" on public.deliveries;
drop policy if exists "delivery admin manage" on public.deliveries;
create policy "delivery assigned partner or admin" on public.deliveries for select to authenticated
using ((select public.is_admin()) or partner_id=(select auth.uid()));

drop policy if exists "order events scoped" on public.order_events;
create policy "order events scoped" on public.order_events for select to authenticated
using ((select public.is_admin()) or actor_id=(select auth.uid())
or (order_id is not null and exists(select 1 from public.orders o where o.id=order_id and ((select public.is_shop_member(o.shop_id)) or exists(select 1 from public.checkouts c where c.id=o.checkout_id and c.customer_id=(select auth.uid())) or (select public.is_assigned_delivery_partner(o.id)))))
or (checkout_id is not null and exists(select 1 from public.checkouts c where c.id=checkout_id and c.customer_id=(select auth.uid()))));

drop policy if exists "notifications owner" on public.notifications;
create policy "notifications owner" on public.notifications for select to authenticated using (user_id=(select auth.uid()) or (select public.is_admin()));
drop policy if exists "notifications owner update" on public.notifications;
create policy "notifications owner update" on public.notifications for update to authenticated using (user_id=(select auth.uid()) or (select public.is_admin())) with check (user_id=(select auth.uid()) or (select public.is_admin()));

drop policy if exists "audit admin only" on public.admin_audit_logs;
create policy "audit admin only" on public.admin_audit_logs for select to authenticated using ((select public.is_admin()));
