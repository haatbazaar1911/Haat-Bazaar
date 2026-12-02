"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  if (user.app_metadata?.role !== "admin") redirect("/");
  return supabase;
}

export async function reviewShop(formData: FormData) {
  const supabase = await requireAdmin();
  const shopId = String(formData.get("shopId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!shopId || !["approved", "rejected", "suspended", "pending"].includes(decision)) {
    throw new Error("Invalid shop review request.");
  }
  const { error } = await supabase.rpc("admin_review_shop", {
    target_shop: shopId,
    decision: decision as "approved" | "rejected" | "suspended" | "pending",
    review_note: undefined,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}

export async function reviewProductSubmission(formData: FormData) {
  const supabase = await requireAdmin();
  const submissionId = String(formData.get("submissionId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!submissionId || !["approved", "rejected"].includes(decision)) {
    throw new Error("Invalid product review request.");
  }
  const { error } = await supabase.rpc("admin_review_product_submission", {
    target_submission: submissionId,
    decision: decision as "approved" | "rejected",
    review_note: undefined,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}
