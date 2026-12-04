-- Admin-only helper for creating complete three-language catalogue products.
create or replace function private.admin_create_catalogue_product_trilingual(
  p_name_en text,
  p_name_hi text,
  p_name_bho text,
  p_unit text,
  p_category_id uuid default null,
  p_description_en text default null,
  p_description_hi text default null,
  p_description_bho text default null,
  p_brand_name text default null,
  p_variant_name text default null,
  p_pack_size text default null,
  p_parent_product_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Admin access required.' using errcode='42501';
  end if;
  if length(trim(coalesce(p_name_en,''))) < 2
     or length(trim(coalesce(p_name_hi,''))) < 1
     or length(trim(coalesce(p_name_bho,''))) < 1
     or length(trim(coalesce(p_unit,''))) < 1 then
    raise exception 'English, Hindi, Bhojpuri names and unit are required.';
  end if;
  if length(trim(coalesce(p_brand_name,''))) > 100
     or length(trim(coalesce(p_variant_name,''))) > 120
     or length(trim(coalesce(p_pack_size,''))) > 40 then
    raise exception 'Brand, variant or pack size is too long.';
  end if;
  if p_category_id is not null and not exists (
    select 1 from public.categories where id=p_category_id and is_active
  ) then raise exception 'Category not found.'; end if;
  if p_parent_product_id is not null and not exists (
    select 1 from public.catalogue_products
    where id=p_parent_product_id and is_active and parent_product_id is null
  ) then raise exception 'Choose an active parent product.'; end if;

  insert into public.catalogue_products(
    category_id,default_unit,created_by,brand_name,variant_name,pack_size,parent_product_id
  ) values (
    p_category_id,trim(p_unit),auth.uid(),
    nullif(trim(coalesce(p_brand_name,'')),''),
    nullif(trim(coalesce(p_variant_name,'')),''),
    nullif(trim(coalesce(p_pack_size,'')),''),
    p_parent_product_id
  ) returning id into v_id;

  insert into public.product_translations(product_id,locale,name,description,search_aliases)
  values
    (v_id,'en',trim(p_name_en),nullif(trim(coalesce(p_description_en,'')),''),array[trim(p_name_en)]),
    (v_id,'hi',trim(p_name_hi),nullif(trim(coalesce(p_description_hi,'')),''),array[trim(p_name_hi)]),
    (v_id,'bho',trim(p_name_bho),nullif(trim(coalesce(p_description_bho,'')),''),array[trim(p_name_bho)]);

  insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data)
  values(auth.uid(),'catalogue_product_created_trilingual','catalogue_product',v_id,
    jsonb_build_object('name_en',p_name_en,'name_hi',p_name_hi,'name_bho',p_name_bho,
      'brand_name',p_brand_name,'variant_name',p_variant_name,'pack_size',p_pack_size));
  return v_id;
end;
$$;

create or replace function public.admin_create_catalogue_product_trilingual(
  p_name_en text,
  p_name_hi text,
  p_name_bho text,
  p_unit text,
  p_category_id uuid default null,
  p_description_en text default null,
  p_description_hi text default null,
  p_description_bho text default null,
  p_brand_name text default null,
  p_variant_name text default null,
  p_pack_size text default null,
  p_parent_product_id uuid default null
) returns uuid
language sql
security definer
set search_path = ''
as $$
  select private.admin_create_catalogue_product_trilingual(
    p_name_en,p_name_hi,p_name_bho,p_unit,p_category_id,
    p_description_en,p_description_hi,p_description_bho,
    p_brand_name,p_variant_name,p_pack_size,p_parent_product_id
  );
$$;
grant execute on function public.admin_create_catalogue_product_trilingual(text,text,text,text,uuid,text,text,text,text,text,text,uuid) to authenticated;

create or replace function private.admin_set_catalogue_product_image(p_product_id uuid,p_image_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required.' using errcode='42501';
  end if;
  if p_image_path is not null and p_image_path not like p_product_id::text || '/catalogue/%' then
    raise exception 'Invalid catalogue image path.';
  end if;
  update public.catalogue_products
  set image_path=p_image_path,updated_at=now()
  where id=p_product_id;
  if not found then raise exception 'Catalogue product not found.'; end if;
end;
$$;

create or replace function public.admin_set_catalogue_product_image(p_product_id uuid,p_image_path text)
returns void
language sql
security definer
set search_path = ''
as $$
  select private.admin_set_catalogue_product_image(p_product_id,p_image_path);
$$;
grant execute on function public.admin_set_catalogue_product_image(uuid,text) to authenticated;
