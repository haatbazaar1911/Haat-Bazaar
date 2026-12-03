-- Haat Bazaar starter master catalogue.
-- Safe to re-run: stable category slugs and product SKUs make this seed idempotent.
-- This seed creates no markets, shops, prices, stock, or fake inventory.

insert into public.categories(slug,icon,sort_order,is_active)
values
 ('vegetables','🥬',10,true),('fruits','🍌',20,true),('grains-pulses','🌾',30,true),
 ('oils-spices','🧂',40,true),('dairy','🥛',50,true),('household','🧹',60,true)
on conflict(slug) do update
set icon=excluded.icon,sort_order=excluded.sort_order,is_active=true;

insert into public.category_translations(category_id,locale,name)
select c.id,v.locale,v.name
from (values
 ('vegetables','hi','सब्ज़ियाँ'),('vegetables','en','Vegetables'),
 ('fruits','hi','फल'),('fruits','en','Fruits'),
 ('grains-pulses','hi','अनाज और दालें'),('grains-pulses','en','Grains & Pulses'),
 ('oils-spices','hi','तेल और मसाले'),('oils-spices','en','Oils & Spices'),
 ('dairy','hi','दूध और डेयरी'),('dairy','en','Dairy'),
 ('household','hi','घर की ज़रूरतें'),('household','en','Household Essentials')
) as v(slug,locale,name)
join public.categories c on c.slug=v.slug
on conflict(category_id,locale) do update set name=excluded.name;

with starter(sku,category_slug,unit) as (
 values
 ('veg-potato','vegetables','kg'),('veg-onion','vegetables','kg'),('veg-tomato','vegetables','kg'),
 ('veg-cauliflower','vegetables','piece'),('veg-brinjal','vegetables','kg'),('veg-cabbage','vegetables','piece'),
 ('veg-green-chilli','vegetables','kg'),('veg-coriander','vegetables','bunch'),('veg-ginger','vegetables','kg'),
 ('veg-garlic','vegetables','kg'),('fruit-banana','fruits','dozen'),('fruit-apple','fruits','kg'),
 ('fruit-orange','fruits','kg'),('fruit-guava','fruits','kg'),('grain-rice','grains-pulses','kg'),
 ('grain-wheat-flour','grains-pulses','kg'),('pulse-arhar-dal','grains-pulses','kg'),('pulse-chana-dal','grains-pulses','kg'),
 ('grocery-sugar','grains-pulses','kg'),('oil-mustard','oils-spices','litre'),('oil-refined','oils-spices','litre'),
 ('spice-salt','oils-spices','kg'),('spice-turmeric','oils-spices','packet'),('spice-red-chilli','oils-spices','packet'),
 ('dairy-milk','dairy','litre'),('dairy-curd','dairy','kg'),('home-bath-soap','household','piece'),
 ('home-detergent','household','packet'),('home-dishwash-bar','household','piece')
)
insert into public.catalogue_products(sku,category_id,default_unit,is_active)
select s.sku,c.id,s.unit,true from starter s join public.categories c on c.slug=s.category_slug
on conflict(sku) do update
set category_id=excluded.category_id,default_unit=excluded.default_unit,is_active=true,updated_at=now();

with names(sku,locale,name,aliases) as (
 values
 ('veg-potato','hi','आलू',array['आलू','potato','aloo']),('veg-potato','en','Potato',array['potato','aloo','आलू']),
 ('veg-onion','hi','प्याज़',array['प्याज','प्याज़','onion','pyaz']),('veg-onion','en','Onion',array['onion','pyaz','प्याज','प्याज़']),
 ('veg-tomato','hi','टमाटर',array['टमाटर','tomato','tamatar']),('veg-tomato','en','Tomato',array['tomato','tamatar','टमाटर']),
 ('veg-cauliflower','hi','फूलगोभी',array['फूलगोभी','cauliflower','gobhi']),('veg-cauliflower','en','Cauliflower',array['cauliflower','gobhi','फूलगोभी']),
 ('veg-brinjal','hi','बैंगन',array['बैंगन','brinjal','eggplant']),('veg-brinjal','en','Brinjal',array['brinjal','eggplant','बैंगन']),
 ('veg-cabbage','hi','पत्तागोभी',array['पत्तागोभी','cabbage']),('veg-cabbage','en','Cabbage',array['cabbage','पत्तागोभी']),
 ('veg-green-chilli','hi','हरी मिर्च',array['हरी मिर्च','green chilli','mirch']),('veg-green-chilli','en','Green Chilli',array['green chilli','chilli','हरी मिर्च']),
 ('veg-coriander','hi','हरा धनिया',array['हरा धनिया','धनिया','coriander']),('veg-coriander','en','Coriander',array['coriander','cilantro','धनिया']),
 ('veg-ginger','hi','अदरक',array['अदरक','ginger','adrak']),('veg-ginger','en','Ginger',array['ginger','adrak','अदरक']),
 ('veg-garlic','hi','लहसुन',array['लहसुन','garlic','lahsun']),('veg-garlic','en','Garlic',array['garlic','lahsun','लहसुन']),
 ('fruit-banana','hi','केला',array['केला','banana','kela']),('fruit-banana','en','Banana',array['banana','kela','केला']),
 ('fruit-apple','hi','सेब',array['सेब','apple','seb']),('fruit-apple','en','Apple',array['apple','seb','सेब']),
 ('fruit-orange','hi','संतरा',array['संतरा','orange','santra']),('fruit-orange','en','Orange',array['orange','santra','संतरा']),
 ('fruit-guava','hi','अमरूद',array['अमरूद','guava','amrood']),('fruit-guava','en','Guava',array['guava','amrood','अमरूद']),
 ('grain-rice','hi','चावल',array['चावल','rice','chawal']),('grain-rice','en','Rice',array['rice','chawal','चावल']),
 ('grain-wheat-flour','hi','गेहूँ का आटा',array['आटा','गेहूँ का आटा','wheat flour','atta']),('grain-wheat-flour','en','Wheat Flour',array['wheat flour','atta','आटा']),
 ('pulse-arhar-dal','hi','अरहर दाल',array['अरहर दाल','तूर दाल','toor dal','arhar dal']),('pulse-arhar-dal','en','Arhar Dal',array['arhar dal','toor dal','तूर दाल']),
 ('pulse-chana-dal','hi','चना दाल',array['चना दाल','chana dal']),('pulse-chana-dal','en','Chana Dal',array['chana dal','चना दाल']),
 ('grocery-sugar','hi','चीनी',array['चीनी','sugar','chini']),('grocery-sugar','en','Sugar',array['sugar','chini','चीनी']),
 ('oil-mustard','hi','सरसों का तेल',array['सरसों का तेल','mustard oil']),('oil-mustard','en','Mustard Oil',array['mustard oil','सरसों का तेल']),
 ('oil-refined','hi','रिफाइंड तेल',array['रिफाइंड तेल','refined oil','cooking oil']),('oil-refined','en','Refined Oil',array['refined oil','cooking oil','रिफाइंड तेल']),
 ('spice-salt','hi','नमक',array['नमक','salt','namak']),('spice-salt','en','Salt',array['salt','namak','नमक']),
 ('spice-turmeric','hi','हल्दी पाउडर',array['हल्दी','हल्दी पाउडर','turmeric']),('spice-turmeric','en','Turmeric Powder',array['turmeric','haldi','हल्दी']),
 ('spice-red-chilli','hi','लाल मिर्च पाउडर',array['लाल मिर्च','लाल मिर्च पाउडर','red chilli powder']),('spice-red-chilli','en','Red Chilli Powder',array['red chilli powder','chilli powder','लाल मिर्च']),
 ('dairy-milk','hi','दूध',array['दूध','milk','doodh']),('dairy-milk','en','Milk',array['milk','doodh','दूध']),
 ('dairy-curd','hi','दही',array['दही','curd','yogurt']),('dairy-curd','en','Curd',array['curd','yogurt','दही']),
 ('home-bath-soap','hi','नहाने का साबुन',array['साबुन','नहाने का साबुन','bath soap']),('home-bath-soap','en','Bath Soap',array['bath soap','soap','साबुन']),
 ('home-detergent','hi','कपड़े धोने का पाउडर',array['डिटर्जेंट','कपड़े धोने का पाउडर','washing powder']),('home-detergent','en','Detergent Powder',array['detergent','washing powder','डिटर्जेंट']),
 ('home-dishwash-bar','hi','बर्तन धोने का बार',array['बर्तन धोने का साबुन','dishwash bar','bartan soap']),('home-dishwash-bar','en','Dishwash Bar',array['dishwash bar','dish soap','बर्तन धोने का साबुन'])
)
insert into public.product_translations(product_id,locale,name,search_aliases)
select p.id,n.locale,n.name,n.aliases from names n join public.catalogue_products p on p.sku=n.sku
on conflict(product_id,locale) do update
set name=excluded.name,search_aliases=excluded.search_aliases;
