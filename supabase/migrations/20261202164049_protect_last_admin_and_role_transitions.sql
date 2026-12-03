-- Protect the last active administrator and clean up role-specific access on demotion.
create or replace function private.admin_set_profile_role(p_user_id uuid,p_role text)
returns void language plpgsql security definer set search_path to 'public','pg_temp'
as $function$
declare v_before_role text; v_admin_count integer;
begin
 if not public.is_admin() then raise exception 'Admin access required.' using errcode='42501'; end if;
 if p_role not in ('customer','shopkeeper','delivery_partner','admin') then raise exception 'Invalid role.'; end if;
 select role::text into v_before_role from public.profiles where id=p_user_id for update;
 if not found then raise exception 'Profile not found.'; end if;
 if v_before_role='admin' and p_role<>'admin' then
  select count(*) into v_admin_count from auth.users
  where raw_app_meta_data->>'role'='admin' and email_confirmed_at is not null;
  if v_admin_count<=1 then raise exception 'The last active administrator cannot be demoted.'; end if;
 end if;
 update public.profiles set role=p_role,updated_at=now() where id=p_user_id;
 update auth.users set raw_app_meta_data=coalesce(raw_app_meta_data,'{}'::jsonb)||jsonb_build_object('role',p_role) where id=p_user_id;
 if p_role<>'shopkeeper' then delete from public.shop_members where user_id=p_user_id; end if;
 if p_role<>'delivery_partner' and exists(
  select 1 from public.deliveries where partner_id=p_user_id and status in ('assigned','picked_up','out_for_delivery')
 ) then raise exception 'Reassign or complete this user''s active deliveries before changing their role.'; end if;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,before_data,after_data)
 values(auth.uid(),'profile_role_changed','profile',p_user_id,
  jsonb_build_object('role',v_before_role),jsonb_build_object('role',p_role));
end; $function$;
