drop policy if exists "shop members manage own listings" on public.shop_listings;
create policy "shop members manage non-suspended listings"
on public.shop_listings for all to authenticated
using (public.is_admin() or (public.is_shop_member(shop_id) and status <> 'suspended'))
with check (public.is_admin() or (public.is_shop_member(shop_id) and status <> 'suspended'));
