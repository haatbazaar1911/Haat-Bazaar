-- Progressive locality launch: a market cannot open until delivery coverage and shop readiness are verified.
create table public.market_delivery_coverage (
  market_id uuid primary key references public.markets(id) on delete cascade,
  is_verified boolean not null default false,
  notes text,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  updated_at timestamptz not null default now(),
  check ((is_verified and verified_at is not null and verified_by is not null) or not is_verified)
);

create index market_delivery_coverage_verified_idx
  on public.market_delivery_coverage(is_verified, market_id);

alter table public.market_delivery_coverage enable row level security;
create policy "admins manage market delivery coverage"
  on public.market_delivery_coverage for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "verified market delivery coverage is public"
  on public.market_delivery_coverage for select to anon, authenticated
  using (is_verified);

grant select on public.market_delivery_coverage to anon, authenticated;
grant insert, update, delete on public.market_delivery_coverage to authenticated;

alter table public.markets alter column is_active set default false;
update public.markets set is_active=false;

create or replace function private.admin_set_market_delivery_coverage(
  p_market_id uuid, p_is_verified boolean, p_notes text default null
) returns void
language plpgsql security definer set search_path=''
as $function$
declare
  v_before jsonb;
begin
  if not public.is_admin() then
    raise exception 'Admin access required.' using errcode='42501';
  end if;
  if not exists(select 1 from public.markets where id=p_market_id) then
    raise exception 'Market not found.';
  end if;
  if p_is_verified and not exists(
    select 1
    from public.shops s
    join public.shop_listings l on l.shop_id=s.id
    where s.market_id=p_market_id
      and s.status='approved'
      and s.is_open
      and l.status='active'
      and l.is_available
      and l.stock_quantity>0
  ) then
    raise exception 'At least one approved, open shop with an in-stock active listing is required before verifying delivery coverage.';
  end if;
  select jsonb_build_object('is_verified',is_verified,'notes',notes)
    into v_before from public.market_delivery_coverage where market_id=p_market_id;
  insert into public.market_delivery_coverage(market_id,is_verified,notes,verified_by,verified_at,updated_at)
  values(p_market_id,p_is_verified,nullif(trim(coalesce(p_notes,'')),''),case when p_is_verified then auth.uid() else null end,case when p_is_verified then now() else null end,now())
  on conflict(market_id) do update set
    is_verified=excluded.is_verified,
    notes=excluded.notes,
    verified_by=excluded.verified_by,
    verified_at=excluded.verified_at,
    updated_at=now();
  if not p_is_verified then
    update public.markets set is_active=false where id=p_market_id;
  end if;
  insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,before_data,after_data)
  values(auth.uid(),'market_delivery_coverage_changed','market',p_market_id,v_before,
    jsonb_build_object('is_verified',p_is_verified,'notes',nullif(trim(coalesce(p_notes,'')),'')));
end;
$function$;

create or replace function private.admin_set_market_active(p_market_id uuid,p_is_active boolean)
returns void language plpgsql security definer set search_path=''
as $function$
declare v_market public.markets%rowtype;
begin
 if not public.is_admin() then raise exception 'Admin access required.' using errcode='42501'; end if;
 select * into v_market from public.markets where id=p_market_id for update;
 if not found then raise exception 'Market not found.'; end if;
 if p_is_active and not exists(
   select 1 from public.market_delivery_coverage c
   where c.market_id=p_market_id and c.is_verified
 ) then
   raise exception 'Verify delivery coverage before opening this locality.';
 end if;
 if p_is_active and not exists(
   select 1 from public.shops s
   join public.shop_listings l on l.shop_id=s.id
   where s.market_id=p_market_id and s.status='approved' and s.is_open
     and l.status='active' and l.is_available and l.stock_quantity>0
 ) then
   raise exception 'At least one approved, open shop with an in-stock active listing is required before opening this locality.';
 end if;
 update public.markets set is_active=p_is_active where id=p_market_id;
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,before_data,after_data)
 values(auth.uid(),'market_active_changed','market',p_market_id,
  jsonb_build_object('is_active',v_market.is_active),jsonb_build_object('is_active',p_is_active));
end; $function$;

grant execute on function private.admin_set_market_delivery_coverage(uuid,boolean,text) to authenticated;
create or replace function public.admin_set_market_delivery_coverage(p_market_id uuid,p_is_verified boolean,p_notes text default null)
returns void language sql security invoker set search_path=''
as $$ select private.admin_set_market_delivery_coverage(p_market_id,p_is_verified,p_notes) $$;
revoke execute on function public.admin_set_market_delivery_coverage(uuid,boolean,text) from public,anon;
grant execute on function public.admin_set_market_delivery_coverage(uuid,boolean,text) to authenticated;
