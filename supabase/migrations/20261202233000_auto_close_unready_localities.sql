create or replace function private.close_market_if_unready(p_market_id uuid)
returns void
language plpgsql security definer set search_path=''
as $function$
begin
 if p_market_id is null then return; end if;
 if not exists(
   select 1 from public.market_delivery_coverage c
   where c.market_id=p_market_id and c.is_verified
 ) or not exists(
   select 1 from public.shops s
   join public.shop_listings l on l.shop_id=s.id
   where s.market_id=p_market_id
     and s.status='approved'
     and s.is_open
     and l.status='active'
     and l.is_available
     and l.stock_quantity>0
 ) then
   update public.markets set is_active=false where id=p_market_id and is_active;
 end if;
end;
$function$;

create or replace function private.close_market_after_shop_change()
returns trigger
language plpgsql security definer set search_path=''
as $function$
begin
 if tg_op='DELETE' then
   perform private.close_market_if_unready(old.market_id);
   return old;
 end if;
 if tg_op='UPDATE' then
   if old.market_id is distinct from new.market_id then
     perform private.close_market_if_unready(old.market_id);
   end if;
   perform private.close_market_if_unready(new.market_id);
 end if;
 return new;
end;
$function$;

create or replace function private.close_market_after_listing_change()
returns trigger
language plpgsql security definer set search_path=''
as $function$
declare v_shop_id uuid; v_market_id uuid;
begin
 if tg_op='DELETE' then v_shop_id:=old.shop_id;
 else v_shop_id:=new.shop_id; end if;
 select market_id into v_market_id from public.shops where id=v_shop_id;
 perform private.close_market_if_unready(v_market_id);
 if tg_op='UPDATE' and old.shop_id is distinct from new.shop_id then
   select market_id into v_market_id from public.shops where id=old.shop_id;
   perform private.close_market_if_unready(v_market_id);
 end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end;
$function$;

drop trigger if exists close_market_after_shop_change on public.shops;
create trigger close_market_after_shop_change
after update of status,is_open,market_id or delete on public.shops
for each row execute function private.close_market_after_shop_change();

drop trigger if exists close_market_after_listing_change on public.shop_listings;
create trigger close_market_after_listing_change
after update of status,is_available,stock_quantity,shop_id or delete on public.shop_listings
for each row execute function private.close_market_after_listing_change();

revoke all on function private.close_market_if_unready(uuid) from public,anon,authenticated;
revoke all on function private.close_market_after_shop_change() from public,anon,authenticated;
revoke all on function private.close_market_after_listing_change() from public,anon,authenticated;
