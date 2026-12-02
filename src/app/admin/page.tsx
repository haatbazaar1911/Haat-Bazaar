import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { reviewProductSubmission, reviewShop } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminLanding() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");
  if (user.app_metadata?.role !== "admin") redirect("/");

  const [{ data: shops, error: shopsError }, { data: submissions, error: submissionsError }] = await Promise.all([
    supabase.from("shops").select("id,name,owner_name,phone,status,created_at").eq("status", "pending").order("created_at", { ascending: true }),
    supabase.from("product_submissions").select("id,name,locale,proposed_unit,status,created_at,shops(name)").eq("status", "pending").order("created_at", { ascending: true }),
  ]);

  return (
    <main className="min-h-screen bg-[#f5f3ec] p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-semibold text-[#174c38]">← Haat Bazaar</Link>
        <header className="mt-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#a66b36]">Marketplace control</p>
          <h1 className="mt-2 text-3xl font-bold text-[#183b2e]">Super Admin</h1>
          <p className="mt-2 text-stone-600">दुकानों और नए catalogue products की मंज़ूरी यहीं से करें।</p>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-sm text-stone-500">दुकान आवेदन लंबित</p>
            <p className="mt-2 text-3xl font-bold text-[#174c38]">{shops?.length ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-sm text-stone-500">नए उत्पाद लंबित</p>
            <p className="mt-2 text-3xl font-bold text-[#174c38]">{submissions?.length ?? 0}</p>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-[#183b2e]">दुकान की मंज़ूरी</h2>
            <span className="text-sm text-stone-500">{shops?.length ?? 0} लंबित</span>
          </div>
          {shopsError ? <p className="mt-4 text-sm text-red-700">दुकान आवेदन लोड नहीं हो पाए: {shopsError.message}</p> : null}
          {!shopsError && !shops?.length ? <p className="mt-4 text-sm text-stone-500">अभी कोई नया दुकान आवेदन नहीं है।</p> : null}
          <div className="mt-4 space-y-3">
            {shops?.map((shop) => (
              <article key={shop.id} className="rounded-xl border border-stone-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-stone-900">{shop.name}</h3>
                    <p className="mt-1 text-sm text-stone-500">{shop.owner_name || "मालिक का नाम नहीं दिया"} · {shop.phone || "फोन नहीं दिया"}</p>
                    <p className="mt-1 text-xs text-stone-400">आवेदन: {new Date(shop.created_at).toLocaleDateString("hi-IN")}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">मंज़ूरी लंबित</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <form action={reviewShop}>
                    <input type="hidden" name="shopId" value={shop.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <button className="rounded-lg bg-[#174c38] px-4 py-2 text-sm font-semibold text-white">मंज़ूर करें</button>
                  </form>
                  <form action={reviewShop}>
                    <input type="hidden" name="shopId" value={shop.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700">अस्वीकार करें</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-[#183b2e]">नए उत्पाद की मंज़ूरी</h2>
            <span className="text-sm text-stone-500">{submissions?.length ?? 0} लंबित</span>
          </div>
          {submissionsError ? <p className="mt-4 text-sm text-red-700">उत्पाद आवेदन लोड नहीं हो पाए: {submissionsError.message}</p> : null}
          {!submissionsError && !submissions?.length ? <p className="mt-4 text-sm text-stone-500">अभी कोई नया उत्पाद आवेदन नहीं है।</p> : null}
          <div className="mt-4 space-y-3">
            {submissions?.map((item) => (
              <article key={item.id} className="rounded-xl border border-stone-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-stone-900">{item.name}</h3>
                    <p className="mt-1 text-sm text-stone-500">{item.shops?.name || "दुकान"} · {item.locale.toUpperCase()} · {item.proposed_unit}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">मंज़ूरी लंबित</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <form action={reviewProductSubmission}>
                    <input type="hidden" name="submissionId" value={item.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <button className="rounded-lg bg-[#174c38] px-4 py-2 text-sm font-semibold text-white">Catalogue में जोड़ें</button>
                  </form>
                  <form action={reviewProductSubmission}>
                    <input type="hidden" name="submissionId" value={item.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700">अस्वीकार करें</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        </section>
        <p className="mt-6 text-xs text-stone-500">Admin access is verified on the server. Approval actions use protected database functions and write audit records.</p>
      </div>
    </main>
  );
}
