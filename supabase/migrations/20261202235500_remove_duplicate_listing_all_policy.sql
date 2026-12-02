-- Remove the legacy ALL policy added after the original listing-policy consolidation.
-- Dedicated INSERT, UPDATE, and DELETE policies remain in place.
drop policy if exists "shop members manage non-suspended listings" on public.shop_listings;
