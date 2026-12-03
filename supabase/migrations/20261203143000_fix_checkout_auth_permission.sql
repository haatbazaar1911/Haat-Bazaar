-- Keep the public RPC invoker-safe: the private SECURITY DEFINER function
-- performs the email-confirmation check with access to auth.users.
create or replace function public.create_customer_checkout(
  p_market_id uuid,
  p_address_id uuid,
  p_items jsonb,
  p_customer_note text default null,
  p_locale text default 'hi'
)
returns uuid
language plpgsql
set search_path to ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'Please sign in before placing an order.';
  end if;

  return private.create_customer_checkout(
    p_market_id,
    p_address_id,
    p_items,
    p_customer_note,
    p_locale
  );
end;
$function$;
