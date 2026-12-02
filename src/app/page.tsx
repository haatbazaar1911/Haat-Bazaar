import { createClient } from "@/lib/supabase/server";
import MarketplaceClient from "./marketplace-client";

export const dynamic="force-dynamic";

export default async function HomePage() {
 const supabase=await createClient();
 const [{data:markets},{data:rows}]=await Promise.all([
  supabase.from("markets").select("id,name,district,village").eq("is_active",true).order("district"),
  supabase.from("catalogue_products").select("id,default_unit,category_id,category_translations(name,locale),product_translations(name,locale,search_aliases),shop_listings(id,price,unit,stock_quantity,is_available,status,shops(id,name,market_id,status,is_open))").eq("is_active",true).order("created_at",{ascending:false}).limit(250)
 ]);
 const mapped=(rows??[]).map(product=>{
  const translations=product.product_translations??[];const hi=translations.find(t=>t.locale==="hi");const en=translations.find(t=>t.locale==="en");
  const listings=(product.shop_listings??[]).filter(l=>l.status==="active"&&l.is_available&&l.stock_quantity>0&&l.shops?.status==="approved"&&l.shops.is_open);
  return {id:product.id,name:hi?.name??en?.name??"सामान",en:en?.name??"",unit:product.default_unit,searchTerms:translations.flatMap(t=>[t.name,...t.search_aliases]),category:product.category_translations.find(t=>t.locale==="hi")?.name??product.category_translations[0]?.name??"अन्य",shops:listings.map(l=>({id:l.shops!.id,listingId:l.id,name:l.shops!.name,price:Number(l.price),unit:l.unit,available:l.is_available,stock:Number(l.stock_quantity),marketId:l.shops!.market_id}))};
 }).filter(p=>p.shops.length>0);
 return <MarketplaceClient markets={markets??[]} products={mapped}/>;
}
