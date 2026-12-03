alter table public.prescription_orders alter column prescription_path drop not null;

drop policy if exists "Customers submit own prescription order" on public.prescription_orders;
create policy "Customers submit own prescription order"
on public.prescription_orders for insert to authenticated
with check (
  customer_id = (select auth.uid())
  and status = 'submitted'
  and quote_subtotal is null
  and total_amount is null
  and delivery_charge = 25
  and delivery_partner_id is null
  and delivery_status = 'unassigned'
  and exists (
    select 1 from public.shops s
    where s.id = prescription_orders.shop_id
      and s.market_id = prescription_orders.market_id
      and s.status = 'approved'
      and s.is_open
      and s.is_medical_shop
  )
  and (
    prescription_path is null
    or prescription_path like (customer_id::text || '/' || id::text || '/%')
  )
);

update storage.buckets set file_size_limit = 1048576 where id = 'marketplace-images';
update storage.buckets set file_size_limit = 3145728 where id = 'medical-prescriptions';
