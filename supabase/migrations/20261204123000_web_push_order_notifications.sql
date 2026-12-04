create extension if not exists pg_net with schema net;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions(user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

drop policy if exists "Users manage their own push subscriptions" on public.push_subscriptions;
create policy "Users manage their own push subscriptions"
  on public.push_subscriptions
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.get_order_push_runtime_secrets()
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, vault
as $$
  select coalesce(jsonb_object_agg(name, decrypted_secret), '{}'::jsonb)
  from vault.decrypted_secrets
  where name in ('haat_push_vapid_private', 'haat_push_hook_secret');
$$;

revoke all on function public.get_order_push_runtime_secrets() from public, anon, authenticated;
grant execute on function public.get_order_push_runtime_secrets() to service_role;

create or replace function private.dispatch_order_push()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, vault, net
as $$
declare
  v_hook_secret text;
begin
  select decrypted_secret
    into v_hook_secret
    from vault.decrypted_secrets
   where name = 'haat_push_hook_secret'
   limit 1;

  if v_hook_secret is null then
    raise warning 'Haat Bazaar push hook secret is not configured; order push skipped for order %', new.id;
    return new;
  end if;

  perform net.http_post(
    url := 'https://islpyejbrhhnjnttrtvu.supabase.co/functions/v1/send-order-push',
    body := jsonb_build_object('order_id', new.id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-haat-push-secret', v_hook_secret
    ),
    timeout_milliseconds := 5000
  );

  return new;
exception when others then
  raise warning 'Haat Bazaar push dispatch failed for order %: %', new.id, sqlerrm;
  return new;
end;
$$;

revoke all on function private.dispatch_order_push() from public, anon, authenticated;

drop trigger if exists dispatch_order_push_after_insert on public.orders;
create trigger dispatch_order_push_after_insert
  after insert on public.orders
  for each row
  execute function private.dispatch_order_push();
