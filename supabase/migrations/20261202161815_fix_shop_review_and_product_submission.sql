alter table public.product_submissions add column if not exists product_id uuid references public.catalogue_products(id);
create or replace function public.admin_review_shop(target_shop uuid, decision public.shop_status, review_note text default null) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 if decision not in ('approved','rejected','suspended','pending') then raise exception 'Invalid shop decision'; end if;
 perform 1 from public.shops where id=target_shop for update;
 if not found then raise exception 'Shop not found'; end if;
 update public.shops set status=decision,updated_at=now() where id=target_shop;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data) values(auth.uid(),'shop_status_changed','shop',target_shop,jsonb_build_object('status',decision,'note',review_note));
end; $$;
drop policy if exists "orders assigned delivery partner" on public.orders;
create policy "orders assigned delivery partner" on public.orders for select to authenticated using (exists(select 1 from public.deliveries d where d.order_id=public.orders.id and d.partner_id=auth.uid()));