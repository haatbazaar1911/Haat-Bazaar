-- Shop applications, approval RPCs and product review.
alter table public.shops add column created_by uuid references public.profiles(id);
alter table public.product_submissions add column product_id uuid references public.catalogue_products(id);

drop policy if exists "approved shops public" on public.shops;
create policy "shops visible to market or owner" on public.shops
for select to anon, authenticated
using (status = 'approved' or created_by = (select auth.uid()) or public.is_admin() or public.is_shop_member(id));
create policy "customer shop applications" on public.shops
for insert to authenticated
with check (created_by = (select auth.uid()) and status = 'pending');

create or replace function public.admin_review_shop(target_shop uuid, decision public.shop_status, review_note text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare shop_owner uuid;
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if decision not in ('approved','rejected','suspended','pending') then raise exception 'Invalid shop decision'; end if;
  select created_by into shop_owner from public.shops where id = target_shop for update;
  if not found then raise exception 'Shop not found'; end if;
  update public.shops set status = decision, updated_at = now() where id = target_shop;
  if decision = 'approved' and shop_owner is not null then
    insert into public.shop_members(shop_id,user_id,membership_role) values(target_shop,shop_owner,'owner')
    on conflict (shop_id,user_id) do nothing;
  end if;
  insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data)
  values(auth.uid(),'shop_status_changed','shop',target_shop,jsonb_build_object('status',decision,'note',review_note));
end;
$$;

create or replace function public.admin_review_product_submission(target_submission uuid, decision public.submission_status, review_note text default null)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare submission public.product_submissions%rowtype; new_product uuid;
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  select * into submission from public.product_submissions where id=target_submission for update;
  if not found then raise exception 'Submission not found'; end if;
  if submission.status <> 'pending' then raise exception 'Submission already reviewed'; end if;
  if decision = 'approved' then
    insert into public.catalogue_products(category_id,default_unit,image_path,created_by)
    values(submission.category_id,submission.proposed_unit,submission.image_path,auth.uid()) returning id into new_product;
    insert into public.product_translations(product_id,locale,name,description,search_aliases)
    values(new_product,submission.locale,submission.name,submission.description,array[submission.name]);
    update public.product_submissions set status=decision,product_id=new_product,reviewed_by=auth.uid(),reviewed_at=now(),review_note=review_note where id=target_submission;
  else
    update public.product_submissions set status=decision,reviewed_by=auth.uid(),reviewed_at=now(),review_note=review_note where id=target_submission;
  end if;
  insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data)
  values(auth.uid(),'product_submission_reviewed','product_submission',target_submission,jsonb_build_object('decision',decision,'product_id',new_product,'note',review_note));
  return new_product;
end;
$$;
revoke all on function public.admin_review_shop(uuid,public.shop_status,text) from public;
revoke all on function public.admin_review_product_submission(uuid,public.submission_status,text) from public;
grant execute on function public.admin_review_shop(uuid,public.shop_status,text) to authenticated;
grant execute on function public.admin_review_product_submission(uuid,public.submission_status,text) to authenticated;
alter function public.is_admin() set search_path = '';
alter function public.is_shop_member(uuid) set search_path = '';
alter function public.is_assigned_delivery_partner(uuid) set search_path = '';
