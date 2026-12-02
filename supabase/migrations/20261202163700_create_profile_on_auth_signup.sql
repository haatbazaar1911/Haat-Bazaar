-- Create the public profile automatically when Supabase Auth creates a user.
create or replace function private.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare v_name text;
begin
  v_name := left(trim(coalesce(new.raw_user_meta_data->>'full_name','')),80);
  insert into public.profiles(id,full_name)
  values(new.id,coalesce(v_name,''))
  on conflict(id) do update
    set full_name=case when excluded.full_name<>'' then excluded.full_name else public.profiles.full_name end,
        updated_at=now();
  return new;
end;
$function$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_auth_user();
