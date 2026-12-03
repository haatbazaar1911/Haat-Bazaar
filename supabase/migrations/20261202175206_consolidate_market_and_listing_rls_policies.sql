-- Remove overlapping permissive policies and make administrator-suspended listings immutable to shop members.
drop policy if exists "shop members manage non-suspended listings" on public.shop_listings;
drop policy if exists "shop members insert own listings" on public.shop_listings;
drop policy if exists "shop members update own listings" on public.shop_listings;

create policy "shop members insert non-suspended listings"
on public.shop_listings for insert to authenticated
with check (
  (select public.is_admin())
  or ((select public.is_shop_member(shop_id)) and status <> 'suspended')
);

create policy "shop members update non-suspended listings"
on public.shop_listings for update to authenticated
using (
  (select public.is_admin())
  or ((select public.is_shop_member(shop_id)) and status <> 'suspended')
)
with check (
  (select public.is_admin())
  or ((select public.is_shop_member(shop_id)) and status <> 'suspended')
);

create policy "shop members delete non-suspended listings"
on public.shop_listings for delete to authenticated
using (
  (select public.is_admin())
  or ((select public.is_shop_member(shop_id)) and status <> 'suspended')
);

-- Closed localities remain discoverable to signed-in shop applicants,
-- while anonymous customers only see active markets.
drop policy if exists "active markets are public" on public.markets;
create policy "active markets are public"
on public.markets for select to anon
using (is_active);
