create or replace function public.confirm_prescription_order(p_order_id uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.confirm_prescription_order(p_order_id); $$;
create or replace function public.quote_prescription_order(p_order_id uuid,p_subtotal numeric,p_note text default null)
returns void language sql security invoker set search_path = ''
as $$ select private.quote_prescription_order(p_order_id,p_subtotal,p_note); $$;
create or replace function public.set_prescription_status(p_order_id uuid,p_status text,p_note text default null)
returns void language sql security invoker set search_path = ''
as $$ select private.set_prescription_status(p_order_id,p_status,p_note); $$;
create or replace function public.assign_prescription_delivery(p_order_id uuid,p_partner_id uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.assign_prescription_delivery(p_order_id,p_partner_id); $$;

revoke all on function public.confirm_prescription_order(uuid) from public, anon;
revoke all on function public.quote_prescription_order(uuid,numeric,text) from public, anon;
revoke all on function public.set_prescription_status(uuid,text,text) from public, anon;
revoke all on function public.assign_prescription_delivery(uuid,uuid) from public, anon;
grant execute on function public.confirm_prescription_order(uuid) to authenticated;
grant execute on function public.quote_prescription_order(uuid,numeric,text) to authenticated;
grant execute on function public.set_prescription_status(uuid,text,text) to authenticated;
grant execute on function public.assign_prescription_delivery(uuid,uuid) to authenticated;
