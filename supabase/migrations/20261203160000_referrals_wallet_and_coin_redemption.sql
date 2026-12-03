
-- Haat Bazaar referrals and wallet ledger
alter table public.profiles add column if not exists referral_code text, add column if not exists referred_by uuid references public.profiles(id) on delete set null;
alter table public.profiles alter column referral_code set default upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
update public.profiles set referral_code=upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)) where referral_code is null;
create unique index if not exists profiles_referral_code_unique on public.profiles(referral_code);
create index if not exists profiles_referred_by_idx on public.profiles(referred_by) where referred_by is not null;

create table if not exists public.referrals (
 id uuid primary key default gen_random_uuid(),
 referrer_id uuid not null references public.profiles(id) on delete cascade,
 referred_user_id uuid not null unique references public.profiles(id) on delete cascade,
 referral_code text not null,
 rewarded_checkout_id uuid references public.checkouts(id) on delete set null,
 rewarded_at timestamptz,
 created_at timestamptz not null default now(),
 constraint referrals_no_self_referral check(referrer_id<>referred_user_id)
);
create index if not exists referrals_referrer_created_idx on public.referrals(referrer_id,created_at desc);

create table if not exists public.wallet_transactions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 amount numeric(12,2) not null check(amount<>0),
 transaction_type text not null check(transaction_type in ('referral_reward','referral_reversal','redemption')),
 description text not null,
 reference_key text not null,
 checkout_id uuid references public.checkouts(id) on delete set null,
 created_at timestamptz not null default now(),
 constraint wallet_transactions_user_reference_unique unique(user_id,reference_key)
);
create index if not exists wallet_transactions_user_created_idx on public.wallet_transactions(user_id,created_at desc);
alter table public.checkouts add column if not exists wallet_discount numeric(12,2) not null default 0 check(wallet_discount>=0 and wallet_discount<=subtotal);

alter table public.referrals enable row level security;
alter table public.wallet_transactions enable row level security;
drop policy if exists "Users can read their own referral records" on public.referrals;
create policy "Users can read their own referral records" on public.referrals for select to authenticated using(referrer_id=(select auth.uid()) or referred_user_id=(select auth.uid()));
drop policy if exists "Users can read their own wallet transactions" on public.wallet_transactions;
create policy "Users can read their own wallet transactions" on public.wallet_transactions for select to authenticated using(user_id=(select auth.uid()));
revoke all on public.referrals from anon,authenticated;
revoke all on public.wallet_transactions from anon,authenticated;
grant select on public.referrals,public.wallet_transactions to authenticated;

create or replace function private.apply_referral_code(p_code text)
returns void language plpgsql security definer set search_path=''
as $function$
declare v_user uuid:=auth.uid(); v_referrer uuid; v_code text:=upper(trim(coalesce(p_code,'')));
begin
 if v_user is null then raise exception 'Please sign in to apply a referral code.'; end if;
 if v_code='' then raise exception 'Enter a valid referral code.'; end if;
 if not exists(select 1 from public.profiles where id=v_user and role='customer') then raise exception 'Referral rewards are available to customer accounts only.'; end if;
 perform 1 from public.profiles where id=v_user for update;
 if not found then raise exception 'Your customer profile is not ready yet.'; end if;
 if exists(select 1 from public.profiles where id=v_user and referred_by is not null) then raise exception 'A referral code has already been applied to this account.'; end if;
 if exists(select 1 from public.checkouts where customer_id=v_user) then raise exception 'A referral code can only be applied before your first order.'; end if;
 select id into v_referrer from public.profiles where referral_code=v_code and role='customer';
 if v_referrer is null then raise exception 'That referral code is not valid.'; end if;
 if v_referrer=v_user then raise exception 'You cannot use your own referral code.'; end if;
 update public.profiles set referred_by=v_referrer where id=v_user;
 insert into public.referrals(referrer_id,referred_user_id,referral_code) values(v_referrer,v_user,v_code);
end;
$function$;
create or replace function public.apply_referral_code(p_code text) returns void language sql set search_path=''
as $function$ select private.apply_referral_code(p_code); $function$;
revoke all on function private.apply_referral_code(text) from public,anon;
grant execute on function private.apply_referral_code(text) to authenticated;
revoke all on function public.apply_referral_code(text) from public,anon;
grant execute on function public.apply_referral_code(text) to authenticated;

create or replace function private.get_my_wallet()
returns table(wallet_balance numeric,referral_code text) language plpgsql security definer set search_path=''
as $function$
declare v_user uuid:=auth.uid();
begin
 if v_user is null then raise exception 'Please sign in to view your wallet.'; end if;
 return query select greatest(coalesce((select sum(w.amount) from public.wallet_transactions w where w.user_id=v_user),0),0)::numeric(12,2),p.referral_code from public.profiles p where p.id=v_user;
end;
$function$;
create or replace function public.get_my_wallet()
returns table(wallet_balance numeric,referral_code text) language sql set search_path=''
as $function$ select * from private.get_my_wallet(); $function$;
revoke all on function private.get_my_wallet() from public,anon;
grant execute on function private.get_my_wallet() to authenticated;
revoke all on function public.get_my_wallet() from public,anon;
grant execute on function public.get_my_wallet() to authenticated;

create or replace function private.award_referral_for_checkout(p_customer_id uuid,p_checkout_id uuid)
returns void language plpgsql security definer set search_path=''
as $function$
declare v_referrer uuid; v_updated integer;
begin
 select referred_by into v_referrer from public.profiles where id=p_customer_id;
 if v_referrer is null then return; end if;
 update public.referrals set rewarded_checkout_id=p_checkout_id,rewarded_at=now() where referred_user_id=p_customer_id and rewarded_at is null;
 get diagnostics v_updated=row_count;
 if v_updated=0 then return; end if;
 insert into public.wallet_transactions(user_id,amount,transaction_type,description,reference_key,checkout_id)
 values
 (v_referrer,100,'referral_reward','₹100 Haat Bazaar Coins for referring a friend','referral:'||p_checkout_id::text||':'||v_referrer::text,p_checkout_id),
 (p_customer_id,100,'referral_reward','₹100 welcome reward for using a friend’s referral','referral:'||p_checkout_id::text||':'||p_customer_id::text,p_checkout_id)
 on conflict(user_id,reference_key) do nothing;
end;
$function$;
revoke all on function private.award_referral_for_checkout(uuid,uuid) from public,anon,authenticated;
create or replace function private.award_referral_for_checkout_trigger()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin perform private.award_referral_for_checkout(new.customer_id,new.id); return new; end;
$function$;
revoke all on function private.award_referral_for_checkout_trigger() from public,anon,authenticated;

create or replace function private.reverse_cancelled_referral_rewards()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
 if new.status='cancelled' and old.status is distinct from new.status then
  insert into public.wallet_transactions(user_id,amount,transaction_type,description,reference_key,checkout_id)
  select w.user_id,-w.amount,'referral_reversal','Referral reward reversed because the first order was cancelled','reversal:'||w.reference_key,new.id
  from public.wallet_transactions w where w.checkout_id=new.id and w.transaction_type='referral_reward' and w.amount>0
  on conflict(user_id,reference_key) do nothing;
  update public.referrals set rewarded_checkout_id=null,rewarded_at=null where rewarded_checkout_id=new.id;
 end if;
 return new;
end;
$function$;
revoke all on function private.reverse_cancelled_referral_rewards() from public,anon,authenticated;

drop trigger if exists award_referral_after_checkout on public.checkouts;
create trigger award_referral_after_checkout after insert on public.checkouts for each row execute function private.award_referral_for_checkout_trigger();
drop trigger if exists reverse_cancelled_referral_rewards on public.checkouts;
create trigger reverse_cancelled_referral_rewards after update of status on public.checkouts for each row execute function private.reverse_cancelled_referral_rewards();

drop function if exists public.create_customer_checkout(uuid,uuid,jsonb,text,text);
drop function if exists private.create_customer_checkout(uuid,uuid,jsonb,text,text);
