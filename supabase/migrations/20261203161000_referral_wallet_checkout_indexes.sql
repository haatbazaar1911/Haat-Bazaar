-- Index checkout foreign keys used by referral cancellation and wallet audit paths.
create index if not exists referrals_rewarded_checkout_id_idx
  on public.referrals(rewarded_checkout_id)
  where rewarded_checkout_id is not null;
create index if not exists wallet_transactions_checkout_id_idx
  on public.wallet_transactions(checkout_id)
  where checkout_id is not null;
