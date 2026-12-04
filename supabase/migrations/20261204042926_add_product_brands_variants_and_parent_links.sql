alter table public.catalogue_products
  add column if not exists brand_name text,
  add column if not exists variant_name text,
  add column if not exists pack_size text,
  add column if not exists parent_product_id uuid references public.catalogue_products(id) on delete set null;

alter table public.catalogue_products
  drop constraint if exists catalogue_products_parent_not_self,
  add constraint catalogue_products_parent_not_self check (parent_product_id is null or parent_product_id <> id),
  drop constraint if exists catalogue_products_brand_name_length,
  add constraint catalogue_products_brand_name_length check (brand_name is null or length(trim(brand_name)) between 1 and 100),
  drop constraint if exists catalogue_products_variant_name_length,
  add constraint catalogue_products_variant_name_length check (variant_name is null or length(trim(variant_name)) between 1 and 120),
  drop constraint if exists catalogue_products_pack_size_length,
  add constraint catalogue_products_pack_size_length check (pack_size is null or length(trim(pack_size)) between 1 and 40);

create index if not exists catalogue_products_parent_product_id_idx on public.catalogue_products(parent_product_id) where parent_product_id is not null;
create index if not exists catalogue_products_brand_name_lower_idx on public.catalogue_products(lower(brand_name)) where brand_name is not null;

alter table public.product_submissions
  add column if not exists brand_name text,
  add column if not exists variant_name text,
  add column if not exists pack_size text,
  add column if not exists parent_product_id uuid references public.catalogue_products(id) on delete set null;

create or replace function private.admin_create_catalogue_variant(
  p_name text,
  p_locale text,
  p_unit text,
  p_category_id uuid default null,
  p_description text default null,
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
  if not public.is_admin() then raise exception 'Admin access required.' using errcode='42501'; end if;
  if length(trim(coalesce(p_name,''))) < 2 or p_locale not in ('hi','en','bho') or length(trim(coalesce(p_unit,''))) < 1 then
    raise exception 'Product name, language and unit are required.';
  end if;
  if nullif(trim(coalesce(p_brand_name,'')),'') is not null and length(trim(p_brand_name)) > 100 then raise exception 'Brand name is too long.'; end if;
  if nullif(trim(coalesce(p_variant_name,'')),'') is not null and length(trim(p_variant_name)) > 120 then raise exception 'Variant name is too long.'; end if;
  if nullif(trim(coalesce(p_pack_size,'')),'') is not null and length(trim(p_pack_size)) > 40 then raise exception 'Pack size is too long.'; end if;
  if p_parent_product_id is not null and not exists (
    select 1 from public.catalogue_products where id=p_parent_product_id and is_active and parent_product_id is null
  ) then raise exception 'Choose an active parent product, not another variant.'; end if;
  if p_category_id is not null and not exists(select 1 from public.categories where id=p_category_id and is_active) then raise exception 'Category not found.'; end if;

  insert into public.catalogue_products(category_id,default_unit,created_by,brand_name,variant_name,pack_size,parent_product_id)
  values(p_category_id,trim(p_unit),auth.uid(),nullif(trim(coalesce(p_brand_name,'')),''),nullif(trim(coalesce(p_variant_name,'')),''),nullif(trim(coalesce(p_pack_size,'')),''),p_parent_product_id)
  returning id into v_id;

  insert into public.product_translations(product_id,locale,name,description,search_aliases)
  values(v_id,p_locale,trim(p_name),nullif(trim(coalesce(p_description,'')),''),array[trim(p_name)]);

  insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data)
  values(auth.uid(),'catalogue_variant_created','catalogue_product',v_id,
    jsonb_build_object('name',p_name,'brand_name',p_brand_name,'variant_name',p_variant_name,'pack_size',p_pack_size,'parent_product_id',p_parent_product_id));
  return v_id;
end;
$$;

create or replace function public.admin_create_catalogue_variant(
  p_name text,
  p_locale text,
  p_unit text,
  p_category_id uuid default null,
  p_description text default null,
  p_brand_name text default null,
  p_variant_name text default null,
  p_pack_size text default null,
  p_parent_product_id uuid default null
) returns uuid
language sql
set search_path = ''
as $$
  select private.admin_create_catalogue_variant($1,$2,$3,$4,$5,$6,$7,$8,$9)
$$;

grant execute on function public.admin_create_catalogue_variant(text,text,text,uuid,text,text,text,text,uuid) to authenticated;

create or replace function private.admin_review_product_submission(
  target_submission uuid,
  decision public.submission_status,
  review_note text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare submission public.product_submissions%rowtype; new_product uuid; requested_note text;
begin
  requested_note := review_note;
  if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  select * into submission from public.product_submissions where id=target_submission for update;
  if not found then raise exception 'Submission not found'; end if;
  if submission.status <> 'pending' then raise exception 'Submission already reviewed'; end if;
  if decision='approved' then
    if submission.parent_product_id is not null and not exists (
      select 1 from public.catalogue_products where id=submission.parent_product_id and is_active and parent_product_id is null
    ) then raise exception 'Parent product is unavailable or invalid.'; end if;
    insert into public.catalogue_products(category_id,default_unit,image_path,created_by,brand_name,variant_name,pack_size,parent_product_id)
    values(submission.category_id,submission.proposed_unit,submission.image_path,auth.uid(),submission.brand_name,submission.variant_name,submission.pack_size,submission.parent_product_id)
    returning id into new_product;
    insert into public.product_translations(product_id,locale,name,description,search_aliases)
    values(new_product,submission.locale,submission.name,submission.description,array[submission.name]);
    update public.product_submissions set status=decision,product_id=new_product,reviewed_by=auth.uid(),reviewed_at=now(),review_note=requested_note where id=target_submission;
  else
    update public.product_submissions set status=decision,reviewed_by=auth.uid(),reviewed_at=now(),review_note=requested_note where id=target_submission;
  end if;
  insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data)
  values(auth.uid(),'product_submission_reviewed','product_submission',target_submission,jsonb_build_object('decision',decision,'product_id',new_product,'note',requested_note));
  return new_product;
end;
$$;
