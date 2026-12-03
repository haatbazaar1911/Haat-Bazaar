"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function updateDelivery(formData:FormData){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(profile?.role!=="delivery_partner")throw new Error("Delivery partner access required.");
 const status=String(formData.get("status")??"");if(!["picked_up","out_for_delivery","delivered","failed"].includes(status))throw new Error("Invalid delivery update.");
 const amount=String(formData.get("collectedAmount")??"").trim();
 const {error:updateError}=await supabase.rpc("partner_update_delivery",{target_order:String(formData.get("orderId")??""),next_status:status,note:String(formData.get("note")??"").trim()||undefined,collected_amount:amount?Number(amount):undefined});
 if(updateError)throw new Error(updateError.message);revalidatePath("/delivery");
}

export async function updatePrescriptionDelivery(formData:FormData){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="delivery_partner")throw new Error("Delivery partner access required.");
 const orderId=String(formData.get("orderId")??"").trim(),status=String(formData.get("status")??"");
 if(!orderId||!["out_for_delivery","delivered"].includes(status))throw new Error("Invalid prescription delivery update.");
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {error:updateError}=await (supabase as any).schema("private").rpc("set_prescription_status",{p_order_id:orderId,p_status:status,p_note:String(formData.get("note")??"").trim()||null});
 if(updateError)throw new Error(updateError.message);revalidatePath("/delivery");revalidatePath("/orders");revalidatePath("/admin");
}
