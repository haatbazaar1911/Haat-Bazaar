-- Fix admin product approval: avoid PL/pgSQL ambiguity between the review_note
-- argument and product_submissions.review_note column.
create or replace function private.admin_review_product_submission(
  target_submission uuid,
  decision submission_status,
  review_note text default null
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  submission public.product_submissions%rowtype;
  new_product uuid;
  requested_note text;
begin
  requested_note := $3;
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  select * into submission
  from public.product_submissions
  where id = target_submission
  for update;
  if not found then raise exception 'Submission not found'; end if;
  if submission.status <> 'pending' then raise exception 'Submission already reviewed'; end if;

  if decision = 'approved' then
    insert into public.catalogue_products(category_id, default_unit, image_path, created_by)
    values (submission.category_id, submission.proposed_unit, submission.image_path, auth.uid())
    returning id into new_product;

    insert into public.product_translations(product_id, locale, name, description, search_aliases)
    values (new_product, submission.locale, submission.name, submission.description, array[submission.name]);

    update public.product_submissions
    set status = decision, product_id = new_product, reviewed_by = auth.uid(),
        reviewed_at = now(), review_note = requested_note
    where id = target_submission;
  else
    update public.product_submissions
    set status = decision, reviewed_by = auth.uid(),
        reviewed_at = now(), review_note = requested_note
    where id = target_submission;
  end if;

  insert into public.admin_audit_logs(admin_id, action, entity_type, entity_id, after_data)
  values (auth.uid(), 'product_submission_reviewed', 'product_submission', target_submission,
          jsonb_build_object('decision', decision, 'product_id', new_product, 'note', requested_note));
  return new_product;
end;
$function$;

-- Rampur Bazaar should be selectable for the admin-coordinated launch.
update public.markets
set is_active = true
where slug = 'rampur-saran-bihar';
