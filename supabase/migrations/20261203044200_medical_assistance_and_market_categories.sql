-- Medical shop directory and doctor visit request support
alter table public.shops add column if not exists is_medical_shop boolean not null default false;
alter table public.shops add column if not exists doctor_visit_available boolean not null default false;
create table if not exists public.medical_visit_requests (
 id uuid primary key default gen_random_uuid(),
 shop_id uuid not null references public.shops(id) on delete cascade,
 market_id uuid not null references public.markets(id) on delete cascade,
 customer_id uuid not null references auth.users(id) on delete cascade,
 patient_name text not null,
 phone text not null,
 preferred_date date,
 notes text,
 status text not null default 'requested' check (status in ('requested','accepted','declined','completed','cancelled')),
 created_at timestamptz not null default now()
);
alter table public.medical_visit_requests enable row level security;
grant select,insert,update on public.medical_visit_requests to authenticated;
create policy "Customers create their own medical visit requests" on public.medical_visit_requests for insert to authenticated with check (
 customer_id=(select auth.uid()) and exists(select 1 from public.shops s where s.id=medical_visit_requests.shop_id and s.market_id=medical_visit_requests.market_id and s.is_medical_shop and s.doctor_visit_available and s.status='approved')
);
create policy "Customers and providers view visit requests" on public.medical_visit_requests for select to authenticated using (
 customer_id=(select auth.uid()) or public.is_admin() or public.is_shop_member(shop_id)
);
create policy "Providers update visit requests" on public.medical_visit_requests for update to authenticated using (
 public.is_admin() or public.is_shop_member(shop_id)
) with check (public.is_admin() or public.is_shop_member(shop_id));
insert into public.categories(slug,icon,sort_order,is_active) values ('food','🍱',500,true),('medicines','💊',600,true) on conflict (slug) do update set is_active=true;
insert into public.category_translations(category_id,locale,name)
select c.id,v.locale,v.name from public.categories c cross join (values ('hi','खाद्य पदार्थ'),('en','Food'),('bho','खाए-पिए के सामान')) v(locale,name) where c.slug='food'
on conflict (category_id,locale) do update set name=excluded.name;
insert into public.category_translations(category_id,locale,name)
select c.id,v.locale,v.name from public.categories c cross join (values ('hi','दवाइयाँ'),('en','Medicines'),('bho','दवाई')) v(locale,name) where c.slug='medicines'
on conflict (category_id,locale) do update set name=excluded.name;
update public.markets set is_active=true where slug in ('rampur-saran-bihar','sohae-saran-bihar','ekma-saran-bihar');

-- Keep every pre-existing category available at the top level. Only the
-- street-food subcategories belong under Food; dairy remains separate.
update public.categories
set parent_id = null
where slug not in ('food-snacks','food-sweets','food-breakfast','food-ready-to-eat','food-dairy');
update public.categories
set parent_id = (select id from public.categories where slug='food')
where slug in ('food-snacks','food-sweets','food-breakfast','food-ready-to-eat');
update public.categories
set parent_id = (select id from public.categories where slug='dairy')
where slug='food-dairy';
