-- Keep privileged implementations outside the exposed public API schema.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter function public.admin_assign_delivery(uuid, uuid) set schema private;
alter function public.admin_create_catalogue_product(text, text, text, uuid, text) set schema private;
alter function public.admin_create_category(text, text, text) set schema private;
alter function public.admin_create_market(text, text, text) set schema private;
alter function public.admin_list_profiles() set schema private;
alter function public.admin_list_shops() set schema private;
alter function public.admin_review_product_submission(uuid, public.submission_status, text) set schema private;
alter function public.admin_review_shop(uuid, public.shop_status, text) set schema private;
alter function public.admin_set_profile_role(uuid, text) set schema private;
alter function public.create_customer_checkout(uuid, uuid, jsonb, text, text) set schema private;
alter function public.partner_update_delivery(uuid, text, text, numeric) set schema private;
alter function public.shop_update_order(uuid, public.order_status, text) set schema private;
alter function public.submit_shop_application(uuid, text, text, text, text, text) set schema private;
alter function public.notify_order_event() set schema private;
alter function public.sync_checkout_status_from_orders() set schema private;

grant execute on all functions in schema private to authenticated;
revoke execute on all functions in schema private from public, anon;

create function public.admin_assign_delivery(p_order_id uuid, p_partner_id uuid)
returns uuid language sql security invoker set search_path = ''
as $$ select private.admin_assign_delivery(p_order_id,p_partner_id) $$;
create function public.admin_create_catalogue_product(p_name text,p_locale text,p_unit text,p_category_id uuid default null,p_description text default null)
returns uuid language sql security invoker set search_path = ''
as $$ select private.admin_create_catalogue_product(p_name,p_locale,p_unit,p_category_id,p_description) $$;
create function public.admin_create_category(p_name text,p_locale text default 'hi',p_icon text default null)
returns uuid language sql security invoker set search_path = ''
as $$ select private.admin_create_category(p_name,p_locale,p_icon) $$;
create function public.admin_create_market(p_name text,p_district text,p_village text)
returns uuid language sql security invoker set search_path = ''
as $$ select private.admin_create_market(p_name,p_district,p_village) $$;
create function public.admin_list_profiles()
returns table(id uuid,full_name text,email text,phone text,role text)
language sql security invoker set search_path = ''
as $$ select * from private.admin_list_profiles() $$;
create function public.admin_list_shops()
returns table(id uuid,name text,owner_name text,phone text,status public.shop_status,created_at timestamptz)
language sql security invoker set search_path = ''
as $$ select * from private.admin_list_shops() $$;
create function public.admin_review_product_submission(target_submission uuid,decision public.submission_status,review_note text default null)
returns uuid language sql security invoker set search_path = ''
as $$ select private.admin_review_product_submission(target_submission,decision,review_note) $$;
create function public.admin_review_shop(target_shop uuid,decision public.shop_status,review_note text default null)
returns void language sql security invoker set search_path = ''
as $$ select private.admin_review_shop(target_shop,decision,review_note) $$;
create function public.admin_set_profile_role(p_user_id uuid,p_role text)
returns void language sql security invoker set search_path = ''
as $$ select private.admin_set_profile_role(p_user_id,p_role) $$;
create function public.create_customer_checkout(p_market_id uuid,p_address_id uuid,p_items jsonb,p_customer_note text default null,p_locale text default 'hi')
returns uuid language sql security invoker set search_path = ''
as $$ select private.create_customer_checkout(p_market_id,p_address_id,p_items,p_customer_note,p_locale) $$;
create function public.partner_update_delivery(target_order uuid,next_status text,note text default null,collected_amount numeric default null)
returns void language sql security invoker set search_path = ''
as $$ select private.partner_update_delivery(target_order,next_status,note,collected_amount) $$;
create function public.shop_update_order(target_order uuid,next_status public.order_status,note text default null)
returns void language sql security invoker set search_path = ''
as $$ select private.shop_update_order(target_order,next_status,note) $$;
create function public.submit_shop_application(p_market_id uuid,p_shop_name text,p_owner_name text,p_phone text,p_address text,p_description text default null)
returns uuid language sql security invoker set search_path = ''
as $$ select private.submit_shop_application(p_market_id,p_shop_name,p_owner_name,p_phone,p_address,p_description) $$;

revoke execute on function public.admin_assign_delivery(uuid,uuid) from public,anon;
revoke execute on function public.admin_create_catalogue_product(text,text,text,uuid,text) from public,anon;
revoke execute on function public.admin_create_category(text,text,text) from public,anon;
revoke execute on function public.admin_create_market(text,text,text) from public,anon;
revoke execute on function public.admin_list_profiles() from public,anon;
revoke execute on function public.admin_list_shops() from public,anon;
revoke execute on function public.admin_review_product_submission(uuid,public.submission_status,text) from public,anon;
revoke execute on function public.admin_review_shop(uuid,public.shop_status,text) from public,anon;
revoke execute on function public.admin_set_profile_role(uuid,text) from public,anon;
revoke execute on function public.create_customer_checkout(uuid,uuid,jsonb,text,text) from public,anon;
revoke execute on function public.partner_update_delivery(uuid,text,text,numeric) from public,anon;
revoke execute on function public.shop_update_order(uuid,public.order_status,text) from public,anon;
revoke execute on function public.submit_shop_application(uuid,text,text,text,text,text) from public,anon;

grant execute on function public.admin_assign_delivery(uuid,uuid) to authenticated;
grant execute on function public.admin_create_catalogue_product(text,text,text,uuid,text) to authenticated;
grant execute on function public.admin_create_category(text,text,text) to authenticated;
grant execute on function public.admin_create_market(text,text,text) to authenticated;
grant execute on function public.admin_list_profiles() to authenticated;
grant execute on function public.admin_list_shops() to authenticated;
grant execute on function public.admin_review_product_submission(uuid,public.submission_status,text) to authenticated;
grant execute on function public.admin_review_shop(uuid,public.shop_status,text) to authenticated;
grant execute on function public.admin_set_profile_role(uuid,text) to authenticated;
grant execute on function public.create_customer_checkout(uuid,uuid,jsonb,text,text) to authenticated;
grant execute on function public.partner_update_delivery(uuid,text,text,numeric) to authenticated;
grant execute on function public.shop_update_order(uuid,public.order_status,text) to authenticated;
grant execute on function public.submit_shop_application(uuid,text,text,text,text,text) to authenticated;
