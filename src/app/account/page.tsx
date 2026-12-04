/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "./actions";
import ReferralPanel from "@/components/referral-panel";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=%2Faccount");

  const [{ data: profile }, { data: addresses }, { count: orderCount }, { data: memberships }, { data: walletRows }, { count: referralCount }, { data: walletSummary }] = await Promise.all([
    (supabase as any).from("profiles").select("full_name,preferred_language,role,referral_code").eq("id", user.id).maybeSingle(),
    (supabase as any).from("customer_addresses").select("id,label,recipient_name,phone,district,village,address_line,landmark,is_default").eq("customer_id", user.id).order("is_default", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("checkouts").select("id", { count: "exact", head: true }).eq("customer_id", user.id),
    (supabase as any).from("shop_members").select("shop_id").eq("user_id", user.id).limit(1),
    (supabase as any).from("wallet_transactions").select("amount,description,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(12),
    (supabase as any).from("referrals").select("id", { count: "exact", head: true }).eq("referrer_id", user.id),
    (supabase as any).rpc("get_my_wallet"),
  ]);

  const isAdmin = user.app_metadata?.role === "admin";
  const isShopPartner = profile?.role === "shopkeeper" || Boolean(memberships?.length);
  const name = profile?.full_name || user.user_metadata?.full_name || "Haat Bazaar customer";
  return (
    <main className="account-portal min-h-screen bg-[#f5f3ec] p-5 sm:p-8">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-3"><Link href="/" className="text-sm font-semibold text-[#174c38]">← Haat Bazaar</Link></div><div className="mt-4 flex justify-end"><form action={logout}><button className="rounded-lg bg-[#174c38] px-5 py-2.5 text-sm font-semibold text-white shadow-sm">Logout</button></form></div>
        <section className="mt-6 rounded-2xl border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#e7f1e9] text-[#174c38] text-xl font-bold">{String(name).slice(0,1).toUpperCase()}</div>
            <div><p className="text-xs font-semibold uppercase tracking-wide text-stone-500">My account</p><h1 className="text-2xl font-bold text-[#183b2e]">{name}</h1><p className="text-sm text-stone-600">{user.email}</p></div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Link href="/orders" className="rounded-xl border p-4 hover:bg-stone-50"><b className="block text-xl">{orderCount ?? 0}</b><span className="text-sm text-stone-600">My orders and order history →</span></Link>
            <Link href="/orders" className="rounded-xl border p-4 hover:bg-stone-50"><b className="block text-xl">{addresses?.length ?? 0}</b><span className="text-sm text-stone-600">Saved delivery addresses →</span></Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">{isShopPartner ? <Link href="/shop" className="rounded-xl border border-[#174c38] bg-[#edf5ee] p-4 font-semibold text-[#174c38] shadow-sm"><span className="block text-xs font-semibold uppercase tracking-wide text-[#64816d]">Shop partner</span><span className="mt-1 block text-base">Open my shop dashboard →</span><span className="mt-1 block text-xs font-normal text-stone-600">Manage your products, orders and shop details.</span></Link> : <Link href="/shop/register" className="rounded-xl border border-[#174c38] p-4 font-semibold text-[#174c38]">Register as a shopkeeper →</Link>}{isAdmin && <Link href="/admin" className="rounded-xl bg-[#174c38] p-4 font-semibold text-white">Open Haat Bazaar Admin Panel →</Link>}</div>
        </section>
        {!isShopPartner && !isAdmin && <ReferralPanel code={profile?.referral_code ?? ""} balance={Number(Array.isArray(walletSummary) ? walletSummary[0]?.wallet_balance ?? 0 : walletSummary?.wallet_balance ?? 0)} referralCount={referralCount ?? 0} referralLink={`https://haat-bazaar.in/?ref=${encodeURIComponent(profile?.referral_code ?? "")}`} /> }
        {(walletRows?.length ?? 0) > 0 && <section className="mt-5 rounded-2xl border bg-white p-6"><h2 className="text-lg font-bold text-[#183b2e]">Wallet activity</h2><div className="mt-3 space-y-3">{walletRows.map((row: any, index: number) => <div key={index} className="flex justify-between gap-3 border-t pt-3 text-sm"><span>{row.description}<small className="mt-1 block text-xs text-stone-500">{new Date(row.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</small></span><b className={Number(row.amount) > 0 ? "text-green-700" : "text-stone-700"}>{Number(row.amount) > 0 ? "+" : ""}₹{Number(row.amount).toFixed(2)}</b></div>)}</div></section>}
        <section className="mt-5 rounded-2xl border bg-white p-6">
          <h2 className="text-lg font-bold text-[#183b2e]">Saved delivery addresses</h2>
          {!addresses?.length && <p className="mt-3 text-sm text-stone-500">Your delivery address will be saved automatically when you place your first order.</p>}
          <div className="mt-3 space-y-3">{(addresses ?? []).map((a: any) => <article key={a.id} className="rounded-xl border p-4"><div className="flex flex-wrap items-center gap-2"><b>{a.label || "Address"}</b>{a.is_default && <span className="rounded-full bg-green-50 px-2 py-1 text-xs text-green-800">Default</span>}</div><p className="mt-1 text-sm">{a.recipient_name} · {a.phone}</p><p className="text-sm text-stone-600">{a.address_line}, {a.village}, {a.district}{a.landmark ? " · " + a.landmark : ""}</p></article>)}</div>
        </section>
        <div className="mt-5 flex flex-wrap gap-3"><Link href="/orders" className="rounded-lg bg-[#174c38] px-5 py-3 font-semibold text-white">View order history</Link><Link href="/" className="rounded-lg border bg-white px-5 py-3 font-semibold text-[#174c38]">Continue shopping</Link></div>
      </div>
    </main>
  );
}
