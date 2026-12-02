import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addCatalogueListing, applyForShop, submitNewProduct } from "./actions";

export const dynamic="force-dynamic";

export default async function ShopLanding({searchParams}:{searchParams:Promise<{application?:string}>}) {
  const params=await searchParams;
  const supabase=await createClient();
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user) redirect("/login");
  const [{data:markets},{data:memberships},{data:products},{data:profile}] = await Promise.all([
    supabase.from("markets").select("id,name,district,village").eq("is_active",true).order("district"),
    supabase.from("shop_members").select("shop_id,membership_role,shops(id,name,status,market_id)").order("created_at",{ascending:false}),
    supabase.from("catalogue_products").select("id,default_unit,product_translations(name,locale)").eq("is_active",true).order("created_at",{ascending:false}).limit(200),
    supabase.from("profiles").select("full_name").eq("id",user.id).maybeSingle()
  ]);
  const shops=(memberships??[]).map(m=>({id:m.shop_id,role:m.membership_role,shop:m.shops})).filter(x=>x.shop);
  const name=profile?.full_name||String(user.user_metadata?.full_name??"");
  return <main className="min-h-screen bg-[#f5f3ec] p-5 sm:p-8"><div className="mx-auto max-w-5xl">
    <Link href="/" className="text-sm font-semibold text-[#174c38]">← Haat Bazaar</Link>
    <header className="mt-8"><p className="text-xs font-bold uppercase tracking-widest text-[#a66b36]">Shopkeeper centre</p><h1 className="mt-2 text-3xl font-bold text-[#183b2e]">दुकानदार सहायता केंद्र</h1><p className="mt-2 text-stone-600">अपनी दुकान जोड़ें, catalogue से सामान चुनें और अपनी कीमत व स्टॉक अपडेट करें।</p></header>
    {params.application==="submitted"&&<p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">आपका आवेदन मिल गया है। Admin की मंज़ूरी के बाद दुकान ग्राहक बाज़ार में दिखाई देगी।</p>}
    <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7"><h2 className="text-xl font-bold text-[#183b2e]">नई दुकान का आवेदन</h2><p className="mt-1 text-sm text-stone-500">दुकान समीक्षा के बाद ही लाइव होगी।</p>
      <form action={applyForShop} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium">दुकान का नाम<input name="shopName" required minLength={2} maxLength={120} placeholder="जैसे: राम किराना स्टोर" className="rounded-lg border p-3 font-normal"/></label>
        <label className="grid gap-1 text-sm font-medium">मालिक का नाम<input name="ownerName" defaultValue={name} required minLength={2} className="rounded-lg border p-3 font-normal"/></label>
        <label className="grid gap-1 text-sm font-medium">मोबाइल नंबर<input name="phone" type="tel" required minLength={10} placeholder="+91..." className="rounded-lg border p-3 font-normal"/></label>
        <label className="grid gap-1 text-sm font-medium">बाज़ार / क्षेत्र<select name="marketId" required defaultValue="" className="rounded-lg border bg-white p-3 font-normal"><option value="" disabled>बाज़ार चुनें</option>{markets?.map(m=><option key={m.id} value={m.id}>{m.name} — {m.village}, {m.district}</option>)}</select></label>
        <label className="grid gap-1 text-sm font-medium sm:col-span-2">दुकान का पता<input name="address" required minLength={5} placeholder="गाँव, सड़क, पहचान का स्थान" className="rounded-lg border p-3 font-normal"/></label>
        <label className="grid gap-1 text-sm font-medium sm:col-span-2">दुकान का परिचय (वैकल्पिक)<textarea name="description" rows={2} className="rounded-lg border p-3 font-normal"/></label>
        <button className="rounded-lg bg-[#174c38] px-5 py-3 text-sm font-semibold text-white sm:col-span-2">दुकान आवेदन भेजें</button>
      </form>
    </section>
    <section className="mt-8"><h2 className="text-xl font-bold text-[#183b2e]">मेरी दुकानें</h2>{!shops.length&&<p className="mt-3 rounded-xl border bg-white p-5 text-sm text-stone-500">अभी आपकी कोई दुकान पंजीकृत नहीं है। ऊपर आवेदन करें।</p>}
      <div className="mt-4 space-y-5">{shops.map(({id,shop})=><article key={id} className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-[#183b2e]">{shop.name}</h3><p className="text-sm text-stone-500">दुकान आईडी: {shop.id}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{shop.status==="approved"?"स्वीकृत":shop.status==="suspended"?"निलंबित":shop.status==="rejected"?"अस्वीकृत":"मंज़ूरी लंबित"}</span></div>
        {shop.status==="approved"?<div className="mt-5 grid gap-5 lg:grid-cols-2">
          <form action={addCatalogueListing} className="grid content-start gap-3 rounded-xl bg-[#f7f6ef] p-4"><h4 className="font-semibold text-[#183b2e]">Catalogue से सामान जोड़ें</h4><input type="hidden" name="shopId" value={id}/><label className="grid gap-1 text-xs">सामान<select name="productId" required className="rounded-lg border bg-white p-2 text-sm">{products?.map(p=><option key={p.id} value={p.id}>{p.product_translations.find(t=>t.locale==="hi")?.name??p.product_translations[0]?.name??p.id}</option>)}</select></label><label className="grid gap-1 text-xs">कीमत (₹)<input name="price" type="number" min="0" step="0.01" required className="rounded-lg border p-2 text-sm"/></label><label className="grid gap-1 text-xs">इकाई<input name="unit" defaultValue="kg" required className="rounded-lg border p-2 text-sm"/></label><label className="grid gap-1 text-xs">स्टॉक मात्रा<input name="stock" type="number" min="0" step="0.001" required className="rounded-lg border p-2 text-sm"/></label><button className="rounded-lg bg-[#174c38] p-2.5 text-sm font-semibold text-white">सामान लाइव करें</button></form>
          <form action={submitNewProduct} className="grid content-start gap-3 rounded-xl bg-[#f7f6ef] p-4"><h4 className="font-semibold text-[#183b2e]">Catalogue में नया सामान नहीं है?</h4><p className="text-xs text-stone-500">नया सामान Admin की मंज़ूरी तक ग्राहक को नहीं दिखेगा।</p><input type="hidden" name="shopId" value={id}/><label className="grid gap-1 text-xs">सामान का नाम<input name="name" required minLength={2} className="rounded-lg border p-2 text-sm"/></label><label className="grid gap-1 text-xs">भाषा<select name="locale" className="rounded-lg border bg-white p-2 text-sm"><option value="hi">हिन्दी</option><option value="en">English</option><option value="bho">भोजपुरी</option></select></label><label className="grid gap-1 text-xs">इकाई<input name="unit" defaultValue="kg" className="rounded-lg border p-2 text-sm"/></label><label className="grid gap-1 text-xs">विवरण<textarea name="description" rows={2} className="rounded-lg border p-2 text-sm"/></label><button className="rounded-lg border border-[#174c38] p-2.5 text-sm font-semibold text-[#174c38]">मंज़ूरी के लिए भेजें</button></form>
        </div>:<p className="mt-4 text-sm text-stone-500">दुकान स्वीकृत होने के बाद catalogue सामान और कीमतें जोड़ सकेंगे।</p>}
      </article>)}</div>
    </section>
  </div></main>;
}
