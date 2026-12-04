drop extension pg_net;
create extension pg_net with schema extensions;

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