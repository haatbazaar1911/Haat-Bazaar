"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function confirmPrescriptionOrder(formData:FormData){
 const supabase=await createClient();const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user)redirect("/login?next=%2Forders");
 const orderId=String(formData.get("orderId")??"").trim();if(!orderId)throw new Error("Missing prescription order.");
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {error}=await (supabase as any).schema("private").rpc("confirm_prescription_order",{p_order_id:orderId});
 if(error)throw new Error(error.message);revalidatePath("/orders");revalidatePath("/shop");revalidatePath("/admin");
}
