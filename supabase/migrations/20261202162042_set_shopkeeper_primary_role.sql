update public.profiles set role='shopkeeper' where id in(select user_id from public.shop_members) and role='customer';
create or replace function public.submit_shop_application(p_market_id uuid,p_shop_name text,p_owner_name text,p_phone text,p_address text,p_description text default null)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user_id uuid:=auth.uid();v_shop_id uuid;v_slug text;
begin
 if v_user_id is null then raise exception 'You must be signed in to apply for a shop.'; end if;
 if length(trim(coalesce(p_shop_name,'')))<2 or length(trim(p_shop_name))>120 then raise exception 'Shop name must be between 2 and 120 characters.'; end if;
 if length(trim(coalesce(p_owner_name,'')))<2 or length(trim(p_owner_name))>100 then raise exception 'Owner name is required.'; end if;
 if length(regexp_replace(coalesce(p_phone,''),'[^0-9]','','g'))<10 then raise exception 'Enter a valid contact phone number.'; end if;
 if length(trim(coalesce(p_address,'')))<5 then raise exception 'Enter the shop address.'; end if;
 if not exists(select 1 from public.markets where id=p_market_id and is_active) then raise exception 'Please select an active market.'; end if;
 insert into public.profiles(id,full_name) values(v_user_id,coalesce(nullif(trim(auth.jwt()->'user_metadata'->>'full_name'),''),'')) on conflict(id) do nothing;
 update public.profiles set role='shopkeeper',updated_at=now() where id=v_user_id and role='customer';
 v_slug:=trim(both '-' from regexp_replace(lower(trim(p_shop_name)),'[^a-z0-9]+','-','g'))||'-'||substr(gen_random_uuid()::text,1,8);
 insert into public.shops(market_id,name,slug,description,address,owner_name,phone,status) values(p_market_id,trim(p_shop_name),v_slug,nullif(trim(p_description),''),trim(p_address),trim(p_owner_name),trim(p_phone),'pending') returning id into v_shop_id;
 insert into public.shop_members(shop_id,user_id,membership_role) values(v_shop_id,v_user_id,'owner');
 return v_shop_id;
end; $$;