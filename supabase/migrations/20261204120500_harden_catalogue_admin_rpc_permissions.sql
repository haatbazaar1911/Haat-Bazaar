-- Public wrappers run with caller privileges; only authenticated callers can reach
-- the private SECURITY DEFINER implementations, which enforce is_admin().
alter function public.admin_create_catalogue_product_trilingual(text,text,text,text,uuid,text,text,text,text,text,text,uuid) security invoker;
alter function public.admin_set_catalogue_product_image(uuid,text) security invoker;
revoke all on function public.admin_create_catalogue_product_trilingual(text,text,text,text,uuid,text,text,text,text,text,text,uuid) from public, anon;
grant execute on function public.admin_create_catalogue_product_trilingual(text,text,text,text,uuid,text,text,text,text,text,text,uuid) to authenticated;
revoke all on function public.admin_set_catalogue_product_image(uuid,text) from public, anon;
grant execute on function public.admin_set_catalogue_product_image(uuid,text) to authenticated;

grant usage on schema private to authenticated;
revoke all on function private.admin_create_catalogue_product_trilingual(text,text,text,text,uuid,text,text,text,text,text,text,uuid) from public, anon;
grant execute on function private.admin_create_catalogue_product_trilingual(text,text,text,text,uuid,text,text,text,text,text,text,uuid) to authenticated;
revoke all on function private.admin_set_catalogue_product_image(uuid,text) from public, anon;
grant execute on function private.admin_set_catalogue_product_image(uuid,text) to authenticated;
