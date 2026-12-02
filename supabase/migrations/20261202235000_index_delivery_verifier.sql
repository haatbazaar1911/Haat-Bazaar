create index if not exists market_delivery_coverage_verified_by_idx on public.market_delivery_coverage(verified_by) where verified_by is not null;
