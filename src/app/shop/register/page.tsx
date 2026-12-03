import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { applyForShop } from "../actions";

export const dynamic = "force-dynamic";

export default async function ShopRegistrationPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=%2Fshop%2Fregister");

  const [{ data: memberships }, { data: markets }, { data: profile }] = await Promise.all([
    // The generated Supabase types do not yet include the shop_members table.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any).from("shop_members").select("shop_id").eq("user_id", user.id).limit(1),
    supabase.from("markets").select("id,name,district,village,is_active").order("district"),
    supabase.from("profiles").select("full_name,role").eq("id", user.id).maybeSingle(),
  ]);
  if (memberships?.length) redirect("/shop");
  const ownerName = profile?.full_name || String(user.user_metadata?.full_name ?? "");

  return (
    <main className="shop-register-page min-h-screen bg-[#f5f3ec] p-5 sm:p-8">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <Link href="/account" className="text-sm font-semibold text-[#174c38]">← My account</Link>
          <Link href="/" className="text-sm font-semibold text-[#174c38]">Haat Bazaar</Link>
        </div>
        <section className="mt-8 rounded-2xl border bg-white p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#a66b36]">HAAT BAZAAR · SHOP PARTNER</p>
          <h1 className="mt-2 text-2xl font-bold text-[#183b2e]">Create your shopkeeper account</h1>
          <p className="mt-2 text-sm text-stone-600">Register your shop separately from customer shopping. Your application will be reviewed by Haat Bazaar admin. You cannot manage products or orders until your shop is approved.</p>
          <form action={applyForShop} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">Shop name<input name="shopName" required minLength={2} maxLength={120} placeholder="Shri Ram General Store" className="rounded-lg border p-3 font-normal" /></label>
            <label className="grid gap-1 text-sm font-medium">Owner name<input name="ownerName" defaultValue={ownerName} required minLength={2} maxLength={100} className="rounded-lg border p-3 font-normal" /></label>
            <label className="grid gap-1 text-sm font-medium">Mobile number<input name="phone" type="tel" required minLength={10} placeholder="+91..." className="rounded-lg border p-3 font-normal" /></label>
            <label className="grid gap-1 text-sm font-medium">Market / locality<select name="marketId" required defaultValue="" className="rounded-lg border bg-white p-3 font-normal"><option value="" disabled>Select market</option>{markets?.map(m => <option key={m.id} value={m.id}>{m.name} — {m.village}, {m.district}{m.is_active ? "" : " (preparing)"}</option>)}</select></label>
            <label className="grid gap-1 text-sm font-medium sm:col-span-2">Shop address<input name="address" required minLength={5} placeholder="Village, road and landmark" className="rounded-lg border p-3 font-normal" /></label>
            <label className="grid gap-1 text-sm font-medium sm:col-span-2">About your shop<textarea name="description" rows={3} className="rounded-lg border p-3 font-normal" /></label>
            <button className="rounded-lg bg-[#174c38] px-5 py-3 text-sm font-semibold text-white sm:col-span-2">Submit shop for admin approval</button>
          </form>
        </section>
      </div>
    </main>
  );
}
