"use server";
/* eslint-disable @typescript-eslint/no-explicit-any */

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


const IMAGE_LIMIT = 1024 * 1024;
const IMAGE_TYPES: Record<string,string> = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
function imageFile(formData:FormData,key:string){const file=formData.get(key);if(!(file instanceof File)||file.size===0)throw new Error("कृपया फोटो चुनें।");if(file.size>IMAGE_LIMIT)throw new Error("फोटो 1 MB से छोटा होना चाहिए।");if(!IMAGE_TYPES[file.type])throw new Error("केवल JPG, PNG या WebP फोटो अपलोड करें।");return file;}
async function verifyShopMember(supabase:any,shopId:string){const {data,error}=await supabase.from("shop_members").select("shop_id,shops(status)").eq("shop_id",shopId).maybeSingle();const shop=Array.isArray(data?.shops)?data.shops[0]:data?.shops;if(error||!data||shop?.status!=="approved")throw new Error("केवल स्वीकृत दुकान के सदस्य फोटो बदल सकते हैं।");}
export async function uploadShopImage(formData:FormData){
 const {supabase}=await signedInClient();const shopId=field(formData,"shopId");const file=imageFile(formData,"image");await verifyShopMember(supabase,shopId);
 const {data:currentShop}=await (supabase as any).from("shops").select("image_path").eq("id",shopId).maybeSingle();
 const path=`${shopId}/shop/${Date.now()}.${IMAGE_TYPES[file.type]}`;
 const {error:uploadError}=await supabase.storage.from("marketplace-images").upload(path,file,{contentType:file.type,upsert:false});
 if(uploadError)throw new Error(uploadError.message);
 const {error}=await (supabase as any).from("shops").update({image_path:path,updated_at:new Date().toISOString()}).eq("id",shopId);
 if(error)throw new Error(error.message);
 if(currentShop?.image_path)await supabase.storage.from("marketplace-images").remove([currentShop.image_path]);
 revalidatePath("/shop");revalidatePath("/");
}
export async function uploadListingImage(formData:FormData){
 const {supabase}=await signedInClient();const shopId=field(formData,"shopId"),listingId=field(formData,"listingId");const file=imageFile(formData,"image");await verifyShopMember(supabase,shopId);
 const {data:listing,error:listingError}=await (supabase as any).from("shop_listings").select("id,image_path").eq("id",listingId).eq("shop_id",shopId).maybeSingle();
 if(listingError||!listing)throw new Error("यह product आपकी दुकान से जुड़ा नहीं है।");
 const path=`${shopId}/products/${listingId}-${Date.now()}.${IMAGE_TYPES[file.type]}`;
 const {error:uploadError}=await supabase.storage.from("marketplace-images").upload(path,file,{contentType:file.type,upsert:false});
 if(uploadError)throw new Error(uploadError.message);
 const {error}=await (supabase as any).from("shop_listings").update({image_path:path}).eq("id",listingId).eq("shop_id",shopId);
 if(error)throw new Error(error.message);
 if(listing.image_path)await supabase.storage.from("marketplace-images").remove([listing.image_path]);
 revalidatePath("/shop");revalidatePath("/");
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
  const shopId=field(formData,"shopId"), productId=field(formData,"productId");
  const price=Number(field(formData,"price")), unit=field(formData,"unit");
  const available=field(formData,"available")!=="false";
  if(!shopId||!productId||!unit||!Number.isFinite(price)||price<0) throw new Error("कृपया सही कीमत भरें।");
  const {data:membership,error:memberError}=await supabase.from("shop_members").select("shop_id,shops(status)").eq("shop_id",shopId).maybeSingle();
  const memberShop=Array.isArray(membership?.shops)?membership.shops[0]:membership?.shops;
  if(memberError||!membership||memberShop?.status!=="approved") throw new Error("केवल स्वीकृत दुकान में ही सामान जोड़ा जा सकता है।");
  const {error}=await supabase.from("shop_listings").upsert({
    shop_id:shopId,product_id:productId,price,unit,stock_quantity:999999,is_available:available,status:available?"active" as const:"out_of_stock" as const
  },{onConflict:"shop_id,product_id"});
  if(error) throw new Error(error.message);
  revalidatePath("/shop");revalidatePath("/");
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
  const available=field(formData,`available_${productId}`)!=="false";
  if(!Number.isFinite(price)||price<0||!unit)throw new Error("चुने गए हर सामान की सही कीमत भरें।");
  return {shop_id:shopId,product_id:productId,price,unit,stock_quantity:999999,is_available:available,status:available?"active" as const:"out_of_stock" as const};
 });
 const {error}=await supabase.from("shop_listings").upsert(rows,{onConflict:"shop_id,product_id"});
 if(error)throw new Error(error.message);
 revalidatePath("/shop");revalidatePath("/");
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
 const lines=(await file.text()).replace(/^\\uFEFF/,"").split(/\\r?\\n/).filter(line=>line.trim());
 if(lines.length<2||lines.length>201)throw new Error("CSV में header और अधिकतम 200 product rows होने चाहिए।");
 const headers=parseCsvLine(lines[0]).map(h=>h.toLowerCase());
 const index=(key:string)=>headers.indexOf(key);
 for(const key of ["product_id","price","unit"])if(index(key)<0)throw new Error(`CSV में ${key} column होना चाहिए।`);
 const rows=lines.slice(1).map((line,i)=>{const cols=parseCsvLine(line);const productId=cols[index("product_id")]??"";const price=Number(cols[index("price")]);const unit=cols[index("unit")]??"";const available=(cols[index("available")]??"true").toLowerCase()!=="false";if(!productId||!unit||!Number.isFinite(price)||price<0)throw new Error(`CSV row ${i+2} में product_id, price या unit गलत है।`);return {shop_id:shopId,product_id:productId,price,unit,stock_quantity:999999,is_available:available,status:available?"active" as const:"out_of_stock" as const};});
 const ids=rows.map(r=>r.product_id);
 if(new Set(ids).size!==ids.length)throw new Error("CSV में एक product_id दो बार नहीं आ सकता।");
 const {data:validProducts,error:productError}=await supabase.from("catalogue_products").select("id").in("id",ids).eq("is_active",true);
 if(productError)throw new Error(productError.message);
 if((validProducts??[]).length!==new Set(ids).size)throw new Error("CSV में कोई product_id catalogue में नहीं मिला या inactive है।");
 const {error}=await supabase.from("shop_listings").upsert(rows,{onConflict:"shop_id,product_id"});
 if(error)throw new Error(error.message);
 revalidatePath("/shop");revalidatePath("/");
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
 }else if(mode==="availability"){
  const available=field(formData,"available")==="true";
  const {error}=await supabase.from("shop_listings").update({is_available:available,status:available?"active":"out_of_stock",stock_quantity:999999}).eq("id",listingId).eq("shop_id",shopId);
  if(error)throw new Error(error.message);
 }else{
  throw new Error("अमान्य listing कार्रवाई।");
 }
 revalidatePath("/shop");revalidatePath("/");
}

export async function submitNewProduct(formData: FormData) {
  const {supabase,user}=await signedInClient();
  const shopId=field(formData,"shopId");
  const {data:membership,error:memberError}=await supabase.from("shop_members").select("shop_id,shops(status)").eq("shop_id",shopId).maybeSingle();
  const memberShop=Array.isArray(membership?.shops)?membership.shops[0]:membership?.shops;
  if(memberError||!membership||memberShop?.status!=="approved") throw new Error("केवल स्वीकृत दुकान से नया सामान भेजा जा सकता है।");
  const {error}=await (supabase as any).from("product_submissions").insert({
    shop_id:shopId,submitted_by:user.id,name:field(formData,"name"),locale:field(formData,"locale")||"hi",
    proposed_unit:field(formData,"unit")||"kg",description:field(formData,"description")||null,
    brand_name:field(formData,"brandName")||null,variant_name:field(formData,"variantName")||null,pack_size:field(formData,"packSize")||null,parent_product_id:field(formData,"parentProductId")||null
  });
  if(error) throw new Error(error.message);
  revalidatePath("/shop");
}

export async function updateShopOrder(formData:FormData){
 const {supabase}=await signedInClient();
 const {error}=await supabase.rpc("shop_update_order",{
  target_order:field(formData,"orderId"),
  next_status:field(formData,"status") as "accepted"|"rejected"|"packing"|"packed"|"out_for_delivery",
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

export async function quotePrescriptionOrder(formData:FormData){
 const {supabase}=await signedInClient();const orderId=field(formData,"orderId"),subtotal=Number(field(formData,"subtotal")),note=field(formData,"note");
 if(!orderId||!Number.isFinite(subtotal)||subtotal<0||subtotal>1000000)throw new Error("दवाइयों का सही कुल मूल्य भरें।");
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {error}=await (supabase as any).rpc("quote_prescription_order",{p_order_id:orderId,p_subtotal:subtotal,p_note:note||null});
 if(error)throw new Error(error.message);revalidatePath("/shop");revalidatePath("/orders");revalidatePath("/admin");
}
export async function updatePrescriptionShopStatus(formData:FormData){
 const {supabase}=await signedInClient();const orderId=field(formData,"orderId"),status=field(formData,"status"),note=field(formData,"note");
 if(!orderId||!["rejected","packing","packed"].includes(status))throw new Error("अमान्य prescription स्थिति।");
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {error}=await (supabase as any).rpc("set_prescription_status",{p_order_id:orderId,p_status:status,p_note:note||null});
 if(error)throw new Error(error.message);revalidatePath("/shop");revalidatePath("/orders");revalidatePath("/admin");revalidatePath("/delivery");
}

export async function logoutShopUser(){
 const supabase=await createClient();
 await supabase.auth.signOut();
 redirect("/");
}
