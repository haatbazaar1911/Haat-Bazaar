drop policy if exists "verified market delivery coverage is public" on public.market_delivery_coverage;
revoke select on public.market_delivery_coverage from anon;
grant select on public.market_delivery_coverage to authenticated;
