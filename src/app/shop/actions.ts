"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

async function signedInClient() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  return { supabase, user };
}

export async function applyForShop(formData: FormData) {
  const { supabase } = await signedInClient();
  const { error } = await supabase.rpc("submit_shop_application", {
    p_market_id: field(formData,"marketId"),
    p_shop_name: field(formData,"shopName"),
    p_owner_name: field(formData,"ownerName"),
    p_phone: field(formData,"phone"),
    p_address: field(formData,"address"),
    p_description: field(formData,"description") || undefined,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/shop");
  redirect("/shop?application=submitted");
}

export async function addCatalogueListing(formData: FormData) {
  const { supabase } = await signedInClient();
  const shopId=field(formData,"shopId");
  const productId=field(formData,"productId");
  const price=Number(field(formData,"price"));
  const stock=Number(field(formData,"stock"));
  const unit=field(formData,"unit");
  if(!shopId||!productId||!unit||!Number.isFinite(price)||price<0||!Number.isFinite(stock)||stock<0) throw new Error("कृपया सही कीमत और स्टॉक भरें।");
  const {data:membership,error:memberError}=await supabase.from("shop_members").select("shop_id,shops(status)").eq("shop_id",shopId).maybeSingle();
  const memberShop=Array.isArray(membership?.shops)?membership.shops[0]:membership?.shops;
  if(memberError||!membership||memberShop?.status!=="approved") throw new Error("केवल स्वीकृत दुकान में ही सामान जोड़ा जा सकता है।");
  const {error}=await supabase.from("shop_listings").upsert({
    shop_id:shopId,product_id:productId,price,unit,stock_quantity:stock,is_available:stock>0,status:stock>0?"active" as const:"out_of_stock" as const
  },{onConflict:"shop_id,product_id"});
  if(error) throw new Error(error.message);
  revalidatePath("/shop");
}

export async function addCatalogueListings(formData:FormData){
 const {supabase}=await signedInClient();
 const shopId=field(formData,"shopId");
 const productIds=formData.getAll("productIds").map(String).filter(Boolean);
 if(!shopId||productIds.length===0)throw new Error("कम से कम एक सामान चुनें।");
 if(productIds.length>200||new Set(productIds).size!==productIds.length)throw new Error("एक बार में अधिकतम 200 अलग-अलग सामान चुनें।");
 const {data:membership,error:memberError}=await supabase.from("shop_members").select("shop_id,shops(status)").eq("shop_id",shopId).maybeSingle();
 const memberShop=Array.isArray(membership?.shops)?membership.shops[0]:membership?.shops;
 if(memberError||!membership||memberShop?.status!=="approved")throw new Error("केवल स्वीकृत दुकान में ही सामान जोड़ा जा सकता है।");
 const rows=productIds.map(productId=>{
  const price=Number(field(formData,`price_${productId}`));
  const unit=field(formData,`unit_${productId}`)||"kg";
  const stock=Number(field(formData,`stock_${productId}`));
  if(!Number.isFinite(price)||price<0||!Number.isFinite(stock)||stock<0||!unit)throw new Error("चुने गए हर सामान की सही कीमत और स्टॉक भरें।");
  return {shop_id:shopId,product_id:productId,price,unit,stock_quantity:stock,is_available:stock>0,status:stock>0?"active" as const:"out_of_stock" as const};
 });
 const {error}=await supabase.from("shop_listings").upsert(rows,{onConflict:"shop_id,product_id"});
 if(error)throw new Error(error.message);
 revalidatePath("/shop");
}
function parseCsvLine(line:string){
 const fields:string[]=[];let value="",quoted=false;
 for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'&&line[i+1]==='"'&&quoted){value+='"';i++;}else if(ch==='"'){quoted=!quoted;}else if(ch===","&&!quoted){fields.push(value.trim());value="";}else value+=ch;}
 fields.push(value.trim());return fields;
}
export async function importCatalogueCsv(formData:FormData){
 const {supabase}=await signedInClient();
 const shopId=field(formData,"shopId");
 const file=formData.get("csvFile");
 if(!(file instanceof File)||file.size===0||file.size>1024*1024)throw new Error("1 MB से छोटी CSV फ़ाइल चुनें।");
 const {data:membership,error:memberError}=await supabase.from("shop_members").select("shop_id,shops(status)").eq("shop_id",shopId).maybeSingle();
 const memberShop=Array.isArray(membership?.shops)?membership.shops[0]:membership?.shops;
 if(memberError||!membership||memberShop?.status!=="approved")throw new Error("केवल स्वीकृत दुकान ही CSV import कर सकती है।");
 const lines=(await file.text()).replace(/^\uFEFF/,"").split(/\r?\n/).filter(line=>line.trim());
 if(lines.length<2||lines.length>201)throw new Error("CSV में header और अधिकतम 200 product rows होने चाहिए।");
 const headers=parseCsvLine(lines[0]).map(h=>h.toLowerCase());
 const index=(key:string)=>headers.indexOf(key);
 for(const key of ["product_id","price","unit","stock"])if(index(key)<0)throw new Error(`CSV में ${key} column होना चाहिए।`);
 const rows=lines.slice(1).map((line,i)=>{const cols=parseCsvLine(line);const productId=cols[index("product_id")]??"";const price=Number(cols[index("price")]);const unit=cols[index("unit")]??"";const stock=Number(cols[index("stock")]);if(!productId||!unit||!Number.isFinite(price)||price<0||!Number.isFinite(stock)||stock<0)throw new Error(`CSV row ${i+2} में product_id, price, unit या stock गलत है।`);return {shop_id:shopId,product_id:productId,price,unit,stock_quantity:stock,is_available:stock>0,status:stock>0?"active" as const:"out_of_stock" as const};});
 const ids=rows.map(r=>r.product_id);
 if(new Set(ids).size!==ids.length)throw new Error("CSV में एक product_id दो बार नहीं आ सकता।");
 const {data:validProducts,error:productError}=await supabase.from("catalogue_products").select("id").in("id",ids).eq("is_active",true);
 if(productError)throw new Error(productError.message);
 if((validProducts??[]).length!==new Set(ids).size)throw new Error("CSV में कोई product_id catalogue में नहीं मिला या inactive है।");
 const {error}=await supabase.from("shop_listings").upsert(rows,{onConflict:"shop_id,product_id"});
 if(error)throw new Error(error.message);
 revalidatePath("/shop");
}
export async function updateShopListing(formData:FormData){
 const {supabase}=await signedInClient();
 const shopId=field(formData,"shopId"),listingId=field(formData,"listingId"),mode=field(formData,"mode");
 const {data:membership,error:memberError}=await supabase.from("shop_members").select("shop_id,shops(status)").eq("shop_id",shopId).maybeSingle();
 const memberShop=Array.isArray(membership?.shops)?membership.shops[0]:membership?.shops;
 if(memberError||!membership||memberShop?.status!=="approved")throw new Error("दुकान की अनुमति नहीं है।");
 if(mode==="remove"){
  const {error}=await supabase.from("shop_listings").update({status:"suspended",is_available:false}).eq("id",listingId).eq("shop_id",shopId);
  if(error)throw new Error(error.message);
 }else if(mode==="details"){
  const price=Number(field(formData,"price")),unit=field(formData,"unit");
  if(!Number.isFinite(price)||price<0||!unit||unit.length>32)throw new Error("कृपया सही कीमत और इकाई भरें।");
  const {error}=await supabase.from("shop_listings").update({price,unit}).eq("id",listingId).eq("shop_id",shopId);
  if(error)throw new Error(error.message);
 }else if(mode==="stock"){
  const stock=Number(field(formData,"stock"));
  if(!Number.isFinite(stock)||stock<0)throw new Error("स्टॉक शून्य या उससे अधिक होना चाहिए।");
  const {error}=await supabase.from("shop_listings").update({stock_quantity:stock,is_available:stock>0,status:stock>0?"active" as const:"out_of_stock" as const}).eq("id",listingId).eq("shop_id",shopId);
  if(error)throw new Error(error.message);
 }else{
  throw new Error("अमान्य listing कार्रवाई।");
 }
 revalidatePath("/shop");
}

export async function submitNewProduct(formData: FormData) {
  const {supabase,user}=await signedInClient();
  const shopId=field(formData,"shopId");
  const {data:membership,error:memberError}=await supabase.from("shop_members").select("shop_id,shops(status)").eq("shop_id",shopId).maybeSingle();
  const memberShop=Array.isArray(membership?.shops)?membership.shops[0]:membership?.shops;
  if(memberError||!membership||memberShop?.status!=="approved") throw new Error("केवल स्वीकृत दुकान से नया सामान भेजा जा सकता है।");
  const {error}=await supabase.from("product_submissions").insert({
    shop_id:shopId,submitted_by:user.id,name:field(formData,"name"),locale:field(formData,"locale")||"hi",
    proposed_unit:field(formData,"unit")||"kg",description:field(formData,"description")||null
  });
  if(error) throw new Error(error.message);
  revalidatePath("/shop");
}

export async function updateShopOrder(formData:FormData){
 const {supabase}=await signedInClient();
 const {error}=await supabase.rpc("shop_update_order",{
  target_order:field(formData,"orderId"),
  next_status:field(formData,"status") as "accepted"|"rejected"|"packing"|"packed",
  note:field(formData,"note")||undefined
 });
 if(error)throw new Error(error.message);
 revalidatePath("/shop");
}

export async function updateShopProfile(formData:FormData){
 const {supabase}=await signedInClient();
 const shopId=field(formData,"shopId");
 const {error}=await supabase.rpc("shop_update_profile",{
  p_shop_id:shopId,
  p_name:field(formData,"name"),
  p_owner_name:field(formData,"ownerName"),
  p_phone:field(formData,"phone"),
  p_address:field(formData,"address"),
  p_description:field(formData,"description"),
  p_is_open:field(formData,"isOpen")==="true"
 });
 if(error)throw new Error(error.message);
 revalidatePath("/shop");revalidatePath("/");
}
