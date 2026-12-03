-- Haat Bazaar pilot database foundation
-- Review and apply only to the dedicated development Supabase project.
create extension if not exists pgcrypto;

create type public.app_role as enum ('customer','shopkeeper','delivery_partner','admin');
create type public.shop_status as enum ('pending','approved','suspended','rejected');
create type public.listing_status as enum ('active','paused','suspended','out_of_stock');
create type public.submission_status as enum ('pending','approved','rejected');
create type public.checkout_status as enum ('placed','partially_accepted','accepted','preparing','ready_for_delivery','out_for_delivery','completed','cancelled');
create type public.order_status as enum ('pending','accepted','rejected','packing','packed','assigned','picked_up','out_for_delivery','delivered','cancelled');
create type public.payment_method as enum ('cod');
create type public.payment_status as enum ('pending','collected','settled','failed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  preferred_language text not null default 'hi' check (preferred_language in ('en','hi','bho')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.markets (
  id uuid primary key default gen_random_uuid(),
  district text not null,
  village text not null,
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.market_translations (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets(id) on delete cascade,
  locale text not null check (locale in ('en','hi','bho')),
  name text not null,
  unique (market_id, locale)
);

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets(id),
  name text not null,
  slug text not null unique,
  description text,
  address text,
  owner_name text,
  phone text,
  status public.shop_status not null default 'pending',
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shop_members (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  membership_role text not null default 'owner' check (membership_role in ('owner','manager','staff')),
  created_at timestamptz not null default now(),
  primary key (shop_id,user_id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id),
  slug text not null unique,
  icon text,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table public.category_translations (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  locale text not null check (locale in ('en','hi','bho')),
  name text not null,
  unique (category_id,locale)
);

create table public.catalogue_products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id),
  sku text unique,
  default_unit text not null default 'kg',
  image_path text,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_translations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.catalogue_products(id) on delete cascade,
  locale text not null check (locale in ('en','hi','bho')),
  name text not null,
  description text,
  search_aliases text[] not null default '{}',
  unique (product_id,locale)
);

create table public.shop_listings (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  product_id uuid not null references public.catalogue_products(id),
  price numeric(12,2) not null check (price >= 0),
  unit text not null,
  stock_quantity numeric(12,3) not null default 0 check (stock_quantity >= 0),
  is_available boolean not null default true,
  status public.listing_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id,product_id)
);

create table public.product_submissions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id),
  submitted_by uuid not null references public.profiles(id),
  name text not null,
  locale text not null default 'hi' check (locale in ('en','hi','bho')),
  category_id uuid references public.categories(id),
  proposed_unit text not null default 'kg',
  description text,
  image_path text,
  status public.submission_status not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  district text not null,
  village text not null,
  market_id uuid references public.markets(id),
  address_line text not null,
  landmark text,
  delivery_instructions text,
  created_at timestamptz not null default now()
);

create table public.checkouts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  market_id uuid not null references public.markets(id),
  address_id uuid references public.customer_addresses(id),
  delivery_snapshot jsonb not null default '{}'::jsonb,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  delivery_charge numeric(12,2) not null default 25 check (delivery_charge >= 0),
  total_amount numeric(12,2) not null check (total_amount = subtotal + delivery_charge),
  payment_method public.payment_method not null default 'cod',
  payment_status public.payment_status not null default 'pending',
  status public.checkout_status not null default 'placed',
  customer_note text,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  checkout_id uuid not null references public.checkouts(id) on delete cascade,
  shop_id uuid not null references public.shops(id),
  subtotal numeric(12,2) not null check (subtotal >= 0),
  status public.order_status not null default 'pending',
  shop_note text,
  accepted_at timestamptz,
  packed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (checkout_id,shop_id)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  listing_id uuid references public.shop_listings(id),
  product_id uuid references public.catalogue_products(id),
  product_name_snapshot text not null,
  unit_snapshot text not null,
  unit_price numeric(12,2) not null check (unit_price >= 0),
  quantity numeric(12,3) not null check (quantity > 0),
  line_total numeric(12,2) not null check (line_total = unit_price * quantity)
);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  partner_id uuid references public.profiles(id),
  status text not null default 'unassigned' check (status in ('unassigned','assigned','picked_up','out_for_delivery','delivered','failed')),
  assigned_at timestamptz,
  picked_up_at timestamptz,
  delivered_at timestamptz,
  delivery_note text,
  cod_collected numeric(12,2) not null default 0 check (cod_collected >= 0),
  created_at timestamptz not null default now()
);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  checkout_id uuid references public.checkouts(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  event_type text not null,
  from_status text,
  to_status text,
  note text,
  created_at timestamptz not null default now(),
  check (checkout_id is not null or order_id is not null)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create index shops_market_status_idx on public.shops(market_id,status);
create index shop_listings_product_status_idx on public.shop_listings(product_id,status,is_available);
create index shop_listings_shop_idx on public.shop_listings(shop_id);
create index product_translations_search_idx on public.product_translations using gin(search_aliases);
create index checkouts_customer_created_idx on public.checkouts(customer_id,created_at desc);
create index orders_shop_status_idx on public.orders(shop_id,status,created_at desc);
create index deliveries_partner_status_idx on public.deliveries(partner_id,status);

-- Authorization helpers rely on trusted app_metadata, never user-editable user_metadata.
create or replace function public.is_admin()
returns boolean language sql stable
as $$ select coalesce((auth.jwt()->'app_metadata'->>'role') = 'admin', false) $$;

create or replace function public.is_shop_member(target_shop uuid)
returns boolean language sql stable security invoker
as $$ select exists (
  select 1 from public.shop_members sm
  where sm.shop_id = target_shop and sm.user_id = auth.uid()
) $$;

create or replace function public.is_assigned_delivery_partner(target_order uuid)
returns boolean language sql stable security invoker
as $$ select exists (
  select 1 from public.deliveries d
  where d.order_id = target_order and d.partner_id = auth.uid()
) $$;

alter table public.profiles enable row level security;
alter table public.markets enable row level security;
alter table public.market_translations enable row level security;
alter table public.shops enable row level security;
alter table public.shop_members enable row level security;
alter table public.categories enable row level security;
alter table public.category_translations enable row level security;
alter table public.catalogue_products enable row level security;
alter table public.product_translations enable row level security;
alter table public.shop_listings enable row level security;
alter table public.product_submissions enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.checkouts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.deliveries enable row level security;
alter table public.order_events enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_audit_logs enable row level security;

create policy "profiles read self or admin" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles update self" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles insert self" on public.profiles for insert to authenticated with check (id = auth.uid());

create policy "active markets are public" on public.markets for select to anon,authenticated using (is_active or public.is_admin());
create policy "market translations public" on public.market_translations for select to anon,authenticated using (exists(select 1 from public.markets m where m.id=market_id and m.is_active) or public.is_admin());
create policy "market admin all" on public.markets for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "market translations admin all" on public.market_translations for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "approved shops public" on public.shops for select to anon,authenticated using (status='approved' or public.is_admin() or public.is_shop_member(id));
create policy "shop members see memberships" on public.shop_members for select to authenticated using (user_id=auth.uid() or public.is_admin() or public.is_shop_member(shop_id));
create policy "shop admin manage" on public.shops for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "shop membership admin manage" on public.shop_members for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "active categories public" on public.categories for select to anon,authenticated using (is_active or public.is_admin());
create policy "category translations public" on public.category_translations for select to anon,authenticated using (exists(select 1 from public.categories c where c.id=category_id and c.is_active) or public.is_admin());
create policy "categories admin all" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "category translations admin all" on public.category_translations for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "active catalogue public" on public.catalogue_products for select to anon,authenticated using (is_active or public.is_admin());
create policy "product translations public" on public.product_translations for select to anon,authenticated using (exists(select 1 from public.catalogue_products p where p.id=product_id and p.is_active) or public.is_admin());
create policy "catalogue admin all" on public.catalogue_products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "product translations admin all" on public.product_translations for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "available listings public" on public.shop_listings for select to anon,authenticated using (
  (status='active' and is_available and exists(select 1 from public.shops s where s.id=shop_id and s.status='approved' and s.is_open))
  or public.is_admin() or public.is_shop_member(shop_id)
);
create policy "shop members manage own listings" on public.shop_listings for all to authenticated using (public.is_admin() or public.is_shop_member(shop_id)) with check (public.is_admin() or public.is_shop_member(shop_id));

create policy "submissions visible to submitter shop and admin" on public.product_submissions for select to authenticated using (submitted_by=auth.uid() or public.is_admin() or public.is_shop_member(shop_id));
create policy "shop members submit products" on public.product_submissions for insert to authenticated with check (submitted_by=auth.uid() and public.is_shop_member(shop_id));
create policy "admins review submissions" on public.product_submissions for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "addresses owner only" on public.customer_addresses for all to authenticated using (customer_id=auth.uid() or public.is_admin()) with check (customer_id=auth.uid() or public.is_admin());
create policy "checkout customer or admin" on public.checkouts for select to authenticated using (customer_id=auth.uid() or public.is_admin());
create policy "customer creates checkout" on public.checkouts for insert to authenticated with check (customer_id=auth.uid());
create policy "checkout admin update" on public.checkouts for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "orders customer shop member or admin" on public.orders for select to authenticated using (
  public.is_admin()
  or exists(select 1 from public.checkouts c where c.id=checkout_id and c.customer_id=auth.uid())
  or public.is_shop_member(shop_id)
);
create policy "orders admin insert" on public.orders for insert to authenticated with check (public.is_admin());
create policy "shop member order status update" on public.orders for update to authenticated using (public.is_admin() or public.is_shop_member(shop_id)) with check (public.is_admin() or public.is_shop_member(shop_id));

create policy "order items customer shop member or admin" on public.order_items for select to authenticated using (
  public.is_admin() or public.is_shop_member((select o.shop_id from public.orders o where o.id=order_id))
  or exists(select 1 from public.orders o join public.checkouts c on c.id=o.checkout_id where o.id=order_id and c.customer_id=auth.uid())
);
create policy "order items admin insert" on public.order_items for insert to authenticated with check (public.is_admin());

create policy "delivery assigned partner or admin" on public.deliveries for select to authenticated using (public.is_admin() or partner_id=auth.uid());
create policy "delivery admin manage" on public.deliveries for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "assigned partner updates delivery" on public.deliveries for update to authenticated using (partner_id=auth.uid()) with check (partner_id=auth.uid());

create policy "order events scoped" on public.order_events for select to authenticated using (
  public.is_admin()
  or actor_id=auth.uid()
  or (order_id is not null and exists(select 1 from public.orders o where o.id=order_id and (public.is_shop_member(o.shop_id) or exists(select 1 from public.checkouts c where c.id=o.checkout_id and c.customer_id=auth.uid()) or public.is_assigned_delivery_partner(o.id))))
  or (checkout_id is not null and exists(select 1 from public.checkouts c where c.id=checkout_id and c.customer_id=auth.uid()))
);
create policy "admin writes order events" on public.order_events for insert to authenticated with check (public.is_admin() or actor_id=auth.uid());

create policy "notifications owner" on public.notifications for select to authenticated using (user_id=auth.uid() or public.is_admin());
create policy "notifications owner update" on public.notifications for update to authenticated using (user_id=auth.uid() or public.is_admin()) with check (user_id=auth.uid() or public.is_admin());
create policy "audit admin only" on public.admin_audit_logs for select to authenticated using (public.is_admin());
create policy "audit admin insert" on public.admin_audit_logs for insert to authenticated with check (public.is_admin());

-- Important: checkout creation, price/stock revalidation, stock reservation, order splitting,
-- ₹25 checkout-level delivery fee and state transitions must be implemented in trusted server code
-- or transactional database functions before accepting real customer orders.

-- Keep membership visibility non-recursive: members see their own membership rows only.
drop policy if exists "shop members see memberships" on public.shop_members;
create policy "users see own memberships" on public.shop_members
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
