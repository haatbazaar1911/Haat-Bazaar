-- Markets remain visible after they are created unless an administrator
-- explicitly changes their active state through the existing admin workflow.
-- Shop edits, shop removals, stock changes, and delivery verification must not
-- silently deactivate a market.
drop trigger if exists close_market_after_shop_change on public.shops;
