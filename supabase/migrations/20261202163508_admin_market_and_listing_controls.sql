-- Admin controls for shop listings and market serviceability.
create or replace function private.admin_set_listing_status(p_listing_id uuid,p_status public.listing_status)
returns void language plpgsql security definer set search_path=''
as $function$
declare v_listing public.shop_listings%rowtype;
begin
 if not public.is_admin() then raise exception 'Admin access required.' using errcode='42501'; end if;
 if p_status not in ('active','paused','suspended','out_of_stock') then raise exception 'Invalid listing status.'; end if;
 select * into v_listing from public.shop_listings where id=p_listing_id for update;
 if not found then raise exception 'Listing not found.'; end if;
 if p_status='active' and v_listing.stock_quantity<=0 then raise exception 'A listing with zero stock cannot be activated.'; end if;
 update public.shop_listings set status=p_status,is_available=(p_status='active' and stock_quantity>0),updated_at=now() where id=p_listing_id;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,before_data,after_data)
 values(auth.uid(),'listing_status_changed','shop_listing',p_listing_id,
  jsonb_build_object('status',v_listing.status,'is_available',v_listing.is_available),
  jsonb_build_object('status',p_status,'is_available',(p_status='active' and v_listing.stock_quantity>0)));
end; $function$;
create or replace function private.admin_set_market_active(p_market_id uuid,p_is_active boolean)
returns void language plpgsql security definer set search_path=''
as $function$
declare v_market public.markets%rowtype;
begin
 if not public.is_admin() then raise exception 'Admin access required.' using errcode='42501'; end if;
 select * into v_market from public.markets where id=p_market_id for update;
 if not found then raise exception 'Market not found.'; end if;
 update public.markets set is_active=p_is_active where id=p_market_id;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,before_data,after_data)
 values(auth.uid(),'market_active_changed','market',p_market_id,
  jsonb_build_object('is_active',v_market.is_active),jsonb_build_object('is_active',p_is_active));
end; $function$;
grant execute on function private.admin_set_listing_status(uuid,public.listing_status) to authenticated;
grant execute on function private.admin_set_market_active(uuid,boolean) to authenticated;
create function public.admin_set_listing_status(p_listing_id uuid,p_status public.listing_status)
returns void language sql security invoker set search_path=''
as $$ select private.admin_set_listing_status(p_listing_id,p_status) $$;
create function public.admin_set_market_active(p_market_id uuid,p_is_active boolean)
returns void language sql security invoker set search_path=''
as $$ select private.admin_set_market_active(p_market_id,p_is_active) $$;
revoke execute on function public.admin_set_listing_status(uuid,public.listing_status) from public,anon;
revoke execute on function public.admin_set_market_active(uuid,boolean) from public,anon;
grant execute on function public.admin_set_listing_status(uuid,public.listing_status) to authenticated;
grant execute on function public.admin_set_market_active(uuid,boolean) to authenticated;
