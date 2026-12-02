do $$
declare veg_fruit uuid; food_snacks uuid; lemon_id uuid; parle_id uuid;
begin
 select id into veg_fruit from public.categories where slug='fruits-fresh' and is_active limit 1;
 select id into food_snacks from public.categories where slug='food-snacks' and is_active limit 1;
 if not exists (select 1 from public.product_translations where locale='en' and lower(name)='lemon') then
   insert into public.catalogue_products(category_id,default_unit,is_active) values (veg_fruit,'piece',true) returning id into lemon_id;
   insert into public.product_translations(product_id,locale,name,search_aliases) values
     (lemon_id,'en','Lemon',array['nimbu','lime']),
     (lemon_id,'hi','नींबू',array['lemon','nimbu']);
 end if;
 if not exists (select 1 from public.product_translations where locale='en' and lower(name)='parle-g biscuits') then
   insert into public.catalogue_products(category_id,default_unit,is_active) values (food_snacks,'packet',true) returning id into parle_id;
   insert into public.product_translations(product_id,locale,name,search_aliases) values
     (parle_id,'en','Parle-G Biscuits',array['parle g','parle-g','glucose biscuits','biscuits']),
     (parle_id,'hi','पारले-जी बिस्कुट',array['parle g','parle-g','बिस्कुट']);
 end if;
 update public.product_translations
 set search_aliases = array(select distinct unnest(search_aliases || array['coriander leaves','dhania patta','धनिया पत्ता']))
 where locale='en' and lower(name)='coriander';
end $$;
