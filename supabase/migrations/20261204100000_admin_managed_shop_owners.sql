-- Admin-managed shops: immediate approval, owner email assignment, and automatic linking on OTP signup.
alter table public.shops add column if not exists owner_email text;
create index if not exists shops_owner_email_lower_idx on public.shops (lower(owner_email)) where owner_email is not null;

create or replace function private.admin_create_shop(
  p_name text,p_market_id uuid,p_owner_name text,p_owner_email text,p_phone text,
  p_is_medical_shop boolean default false,p_doctor_visit_available boolean default false
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_shop_id uuid; v_email text := nullif(lower(trim(p_owner_email)), ''); v_user_id uuid;
begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Shop name is required'; end if;
 if not exists(select 1 from public.markets where id=p_market_id) then raise exception 'Market not found'; end if;
 if v_email is null or position('@' in v_email)<2 then raise exception 'A valid owner email is required'; end if;
 if p_is_medical_shop and nullif(trim(p_phone),'') is null then raise exception 'Medical shop phone number is required'; end if;
 insert into public.shops(name,market_id,slug,owner_name,owner_email,phone,is_medical_shop,doctor_visit_available,status,is_open,created_by)
 values(trim(p_name),p_market_id,trim(both '-' from regexp_replace(lower(trim(p_name)),'[^a-z0-9]+','-','g'))||'-'||substr(gen_random_uuid()::text,1,8),
 nullif(trim(p_owner_name),''),v_email,nullif(trim(p_phone),''),coalesce(p_is_medical_shop,false),
 coalesce(p_is_medical_shop,false) and coalesce(p_doctor_visit_available,false),'approved',true,auth.uid())
 returning id into v_shop_id;
 select id into v_user_id from auth.users where lower(email)=v_email order by created_at desc limit 1;
 if v_user_id is not null then
  insert into public.shop_members(shop_id,user_id,membership_role) values(v_shop_id,v_user_id,'owner')
  on conflict(shop_id,user_id) do update set membership_role='owner';
  update public.profiles set role='shopkeeper',updated_at=now() where id=v_user_id;
 end if;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data)
 values(auth.uid(),'admin_shop_created','shop',v_shop_id,jsonb_build_object('owner_email',v_email,'status','approved','market_id',p_market_id));
 return v_shop_id;
end;
$$;

create or replace function private.admin_set_shop_owner_email(p_shop_id uuid,p_owner_email text)
returns void language plpgsql security definer set search_path=''
as $$
declare v_email text := nullif(lower(trim(p_owner_email)), ''); v_user_id uuid;
begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 if not exists(select 1 from public.shops where id=p_shop_id) then raise exception 'Shop not found'; end if;
 if v_email is not null and (position('@' in v_email)<2 or length(v_email)>254) then raise exception 'Enter a valid owner email'; end if;
 update public.shops set owner_email=v_email,updated_at=now() where id=p_shop_id;
 delete from public.shop_members where shop_id=p_shop_id and membership_role='owner';
 if v_email is not null then
  select id into v_user_id from auth.users where lower(email)=v_email order by created_at desc limit 1;
  if v_user_id is not null then
   insert into public.shop_members(shop_id,user_id,membership_role) values(p_shop_id,v_user_id,'owner')
   on conflict(shop_id,user_id) do update set membership_role='owner';
   update public.profiles set role='shopkeeper',updated_at=now() where id=v_user_id;
  end if;
 end if;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data)
 values(auth.uid(),'shop_owner_email_changed','shop',p_shop_id,jsonb_build_object('owner_email',v_email,'linked_user_id',v_user_id));
end;
$$;

create or replace function private.link_assigned_shop_owner()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_shop record;
begin
 if new.email is null then return new; end if;
 insert into public.profiles(id,full_name)
 values(new.id,left(trim(coalesce(new.raw_user_meta_data->>'full_name','')),80))
 on conflict(id) do nothing;
 for v_shop in select id from public.shops where lower(owner_email)=lower(new.email) and status='approved'
 loop
  insert into public.shop_members(shop_id,user_id,membership_role) values(v_shop.id,new.id,'owner')
  on conflict(shop_id,user_id) do update set membership_role='owner';
 end loop;
 update public.profiles set role='shopkeeper',updated_at=now() where id=new.id
 and exists(select 1 from public.shop_members where user_id=new.id);
 return new;
end;
$$;
drop trigger if exists link_assigned_shop_owner on auth.users;
create trigger link_assigned_shop_owner after insert or update of email on auth.users
for each row execute function private.link_assigned_shop_owner();

create or replace function public.admin_create_shop(p_name text,p_market_id uuid,p_owner_name text,p_owner_email text,p_phone text,p_is_medical_shop boolean default false,p_doctor_visit_available boolean default false)
returns uuid language sql security invoker set search_path=''
as $$ select private.admin_create_shop(p_name,p_market_id,p_owner_name,p_owner_email,p_phone,p_is_medical_shop,p_doctor_visit_available) $$;
create or replace function public.admin_set_shop_owner_email(p_shop_id uuid,p_owner_email text)
returns void language sql security invoker set search_path=''
as $$ select private.admin_set_shop_owner_email(p_shop_id,p_owner_email) $$;

revoke all on function private.admin_create_shop(text,uuid,text,text,text,boolean,boolean) from public,anon;
revoke all on function private.admin_set_shop_owner_email(uuid,text) from public,anon;
grant execute on function private.admin_create_shop(text,uuid,text,text,text,boolean,boolean) to authenticated;
grant execute on function private.admin_set_shop_owner_email(uuid,text) to authenticated;
revoke all on function public.admin_create_shop(text,uuid,text,text,text,boolean,boolean) from public,anon;
revoke all on function public.admin_set_shop_owner_email(uuid,text) from public,anon;
grant execute on function public.admin_create_shop(text,uuid,text,text,text,boolean,boolean) to authenticated;
grant execute on function public.admin_set_shop_owner_email(uuid,text) to authenticated;
