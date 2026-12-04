-- Restrict catalogue administration RPCs to signed-in callers.
-- The functions also enforce public.is_admin() internally.
revoke all on function public.admin_create_catalogue_product_trilingual(text,text,text,text,uuid,text,text,text,text,text,text,uuid) from public, anon;
grant execute on function public.admin_create_catalogue_product_trilingual(text,text,text,text,uuid,text,text,text,text,text,text,uuid) to authenticated;
revoke all on function public.admin_set_catalogue_product_image(uuid,text) from public, anon;
grant execute on function public.admin_set_catalogue_product_image(uuid,text) to authenticated;

-- Private implementation functions are callable only through the guarded public wrappers.
revoke all on function private.admin_create_catalogue_product_trilingual(text,text,text,text,uuid,text,text,text,text,text,text,uuid) from public, anon, authenticated;
revoke all on function private.admin_set_catalogue_product_image(uuid,text) from public, anon, authenticated;
