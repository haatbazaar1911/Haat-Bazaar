-- Place the original starter products into the matching subcategories from the reference catalogue.
insert into public.categories(slug,parent_id,icon,sort_order,is_active)
select 'grocery-salt',id,'🧂',110,true from public.categories where slug='oils-spices'
on conflict(slug) do update set parent_id=excluded.parent_id,icon=excluded.icon,is_active=true;
insert into public.category_translations(category_id,locale,name)
select id,v.locale,v.name from public.categories c cross join (values('en','Salt'),('hi','नमक')) v(locale,name)
where c.slug='grocery-salt'
on conflict(category_id,locale) do update set name=excluded.name;

update public.catalogue_products p set category_id=c.id,updated_at=now()
from public.categories c where
 (p.sku in ('grain-rice') and c.slug='grocery-rice') or
 (p.sku in ('grain-wheat-flour') and c.slug='grocery-atta-flour') or
 (p.sku in ('pulse-arhar-dal','pulse-chana-dal') and c.slug='grocery-dal-pulses') or
 (p.sku in ('veg-potato','veg-onion') and c.slug='vegetables-potato-onion') or
 (p.sku in ('veg-tomato','veg-green-chilli') and c.slug='vegetables-tomato-chilli') or
 (p.sku in ('veg-cauliflower','veg-brinjal','veg-cabbage','veg-ginger','veg-garlic') and c.slug='vegetables-seasonal') or
 (p.sku in ('veg-coriander') and c.slug='vegetables-leafy') or
 (p.sku in ('fruit-banana','fruit-apple','fruit-orange','fruit-guava') and c.slug='fruits-fresh') or
 (p.sku in ('oil-mustard','oil-refined') and c.slug='grocery-oil-ghee') or
 (p.sku in ('spice-turmeric','spice-red-chilli') and c.slug='grocery-spices') or
 (p.sku in ('spice-salt') and c.slug='grocery-salt') or
 (p.sku in ('grocery-sugar') and c.slug='grocery-sugar-jaggery') or
 (p.sku in ('dairy-milk','dairy-curd') and c.slug='food-dairy') or
 (p.sku in ('home-bath-soap') and c.slug='general-personal-care') or
 (p.sku in ('home-detergent','home-dishwash-bar') and c.slug='general-cleaning');