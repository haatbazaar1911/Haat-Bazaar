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
  const {data:membership,error:memberError}=await supabase.from("shop_members").select("shop_id").eq("shop_id",shopId).maybeSingle();
  if(memberError||!membership) throw new Error("इस दुकान में आपका अधिकार सत्यापित नहीं हुआ।");
  const {error}=await supabase.from("shop_listings").upsert({
    shop_id:shopId,product_id:productId,price,unit,stock_quantity:stock,is_available:stock>0,status:stock>0?"active":"out_of_stock"
  },{onConflict:"shop_id,product_id"});
  if(error) throw new Error(error.message);
  revalidatePath("/shop");
}

export async function submitNewProduct(formData: FormData) {
  const {supabase,user}=await signedInClient();
  const shopId=field(formData,"shopId");
  const {data:membership,error:memberError}=await supabase.from("shop_members").select("shop_id").eq("shop_id",shopId).maybeSingle();
  if(memberError||!membership) throw new Error("इस दुकान में आपका अधिकार सत्यापित नहीं हुआ।");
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
