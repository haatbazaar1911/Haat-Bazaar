create or replace function private.shop_update_profile(
 p_shop_id uuid,
 p_name text,
 p_owner_name text,
 p_phone text,
 p_address text,
 p_description text,
 p_is_open boolean
) returns void
language plpgsql security definer set search_path=''
as $function$
declare v_shop public.shops%rowtype;
begin
 if not public.is_shop_member(p_shop_id) then
   raise exception 'Shop membership required.' using errcode='42501';
 end if;
 select * into v_shop from public.shops where id=p_shop_id for update;
 if not found then raise exception 'Shop not found.'; end if;
 if v_shop.status not in ('pending','approved') then
   raise exception 'Only pending or approved shops can update their profile.';
 end if;
 if length(trim(coalesce(p_name,'')))<2 or length(trim(coalesce(p_owner_name,'')))<2
   or length(trim(coalesce(p_phone,'')))<10 or length(trim(coalesce(p_address,'')))<5 then
   raise exception 'Shop name, owner, valid phone and address are required.';
 end if;
 update public.shops set
   name=trim(p_name),
   owner_name=trim(p_owner_name),
   phone=trim(p_phone),
   address=trim(p_address),
   description=nullif(trim(coalesce(p_description,'')),''),
   is_open=case when v_shop.status='approved' then p_is_open else false end,
   updated_at=now()
 where id=p_shop_id;
end;
$function$;
grant execute on function private.shop_update_profile(uuid,text,text,text,text,text,boolean) to authenticated;
create or replace function public.shop_update_profile(
 p_shop_id uuid,p_name text,p_owner_name text,p_phone text,p_address text,p_description text,p_is_open boolean
) returns void language sql security invoker set search_path=''
as $$ select private.shop_update_profile(p_shop_id,p_name,p_owner_name,p_phone,p_address,p_description,p_is_open) $$;
revoke execute on function public.shop_update_profile(uuid,text,text,text,text,text,boolean) from public,anon;
grant execute on function public.shop_update_profile(uuid,text,text,text,text,text,boolean) to authenticated;
