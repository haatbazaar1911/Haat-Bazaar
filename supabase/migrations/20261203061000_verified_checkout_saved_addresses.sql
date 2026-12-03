-- Customer verification, reusable default address, and safe shop status transition.
alter table public.customer_addresses
  add column if not exists is_default boolean not null default false;

with ranked as (select id,row_number() over (partition by customer_id order by created_at,id) as rn from public.customer_addresses) update public.customer_addresses a set is_default=true from ranked r where a.id=r.id and r.rn=1 and not exists (select 1 from public.customer_addresses x where x.customer_id=a.customer_id and x.is_default);

create unique index if not exists customer_addresses_one_default_per_customer
  on public.customer_addresses(customer_id) where is_default;

create or replace function public.set_first_customer_address_default()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from public.customer_addresses where customer_id = new.customer_id and is_default) then
    new.is_default := true;
  end if;
  return new;
end;
$$;

drop trigger if exists customer_addresses_default_on_insert on public.customer_addresses;
create trigger customer_addresses_default_on_insert
before insert on public.customer_addresses
for each row execute function public.set_first_customer_address_default();

create or replace function public.create_customer_checkout(
  p_market_id uuid,
  p_address_id uuid,
  p_items jsonb,
  p_customer_note text default null,
  p_locale text default 'hi'
)
returns uuid
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Please sign in before placing an order.';
  end if;
  if not exists (
    select 1 from auth.users
    where id = auth.uid() and email_confirmed_at is not null
  ) then
    raise exception 'Please verify your email before placing an order.';
  end if;
  return private.create_customer_checkout(p_market_id,p_address_id,p_items,p_customer_note,p_locale);
end;
$$;

revoke all on function public.create_customer_checkout(uuid,uuid,jsonb,text,text) from public;
grant execute on function public.create_customer_checkout(uuid,uuid,jsonb,text,text) to authenticated;
