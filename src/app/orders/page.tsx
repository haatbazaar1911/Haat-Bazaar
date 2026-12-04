/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {cookies} from "next/headers";
import {confirmPrescriptionOrder} from "./actions";

export const dynamic="force-dynamic";

const formatIST=(value:string)=>new Date(value).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"});
const statusNames:Record<string,string>={pending:"Pending",accepted:"Accepted",packing:"Packing",packed:"Packed",assigned:"Delivery assigned",picked_up:"Picked up",out_for_delivery:"Out for delivery",delivered:"Delivered",cancelled:"Cancelled",rejected:"Rejected",confirmed:"Confirmed",processing:"Processing"};

export default async function OrdersPage(){
 const cookieStore=await cookies();
 const rawLocale=cookieStore.get("haat-bazaar-locale")?.value;
 const locale=rawLocale==="en"||rawLocale==="bho"?rawLocale:"hi";
 const t=(hi:string,en:string,bho:string)=>locale==="hi"?hi:locale==="bho"?bho:en;
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)redirect("/login?next=%2Forders");

 const [{data:checkouts,error:ordersError},{data:prescriptions}]=await Promise.all([
  (supabase as any).from("checkouts").select("id,status,subtotal,wallet_discount,delivery_charge,total_amount,payment_method,created_at,orders(id,status,subtotal,shops(name),order_items(product_name_snapshot,unit_snapshot,quantity,line_total))").eq("customer_id",user.id).order("created_at",{ascending:false}),
  (supabase as any).from("prescription_orders").select("id,customer_name,phone,district,village,address_line,landmark,customer_note,quote_subtotal,delivery_charge,total_amount,status,prescription_path,created_at,shop_note,shops(name)").eq("customer_id",user.id).order("created_at",{ascending:false})
 ]);
 const prescriptionOrders=await Promise.all((prescriptions??[]).map(async(order:any)=>({...order,prescriptionUrl:order.prescription_path?(await supabase.storage.from("medical-prescriptions").createSignedUrl(order.prescription_path,3600)).data?.signedUrl??null:null})));
 const statusText=(status:string)=>statusNames[status]??status.replaceAll("_"," ").replace(/\\b\\w/g,(c)=>c.toUpperCase());
 return <main className="orders-page min-h-screen bg-[#f5f3ec] p-5 sm:p-8"><div className="mx-auto max-w-4xl">
  <Link href="/" className="text-sm font-semibold text-[#174c38]">← Haat Bazaar</Link>
  <h1 className="mt-8 text-3xl font-bold text-[#183b2e]">{t("मेरे ऑर्डर","My orders","हमार ऑर्डर")}</h1>
  <p className="mt-2 text-stone-600">{t("अपने ऑर्डर और उनकी ताज़ा स्थिति यहाँ देखें।","A simple list of your orders with the latest status.","अपना ऑर्डर आ ओकर ताजा स्थिति इहाँ देखीं।")}</p>
  {ordersError&&<p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{ordersError.message}</p>}
  {!checkouts?.length&&<p className="mt-6 rounded-xl border bg-white p-6 text-sm text-stone-500">{t("अभी आपका कोई ऑर्डर नहीं है।","You have no orders yet.","अभी रउरा कवनो ऑर्डर नइखे।")}</p>}
  <div className="mt-6 space-y-3">{(checkouts??[]).map((c:any)=>{
   const shopOrders=c.orders??[];
   const statuses=[...new Set(shopOrders.map((o:any)=>o.status).filter(Boolean))] as string[];
   const currentStatus=statuses.length===1?statusText(statuses[0]):statuses.length? t("दुकान के अनुसार अपडेट","Updates by shop","दुकान के हिसाब से अपडेट"):statusText(c.status);
   const itemCount=shopOrders.reduce((sum:number,o:any)=>sum+(o.order_items??[]).reduce((n:number,item:any)=>n+Number(item.quantity||0),0),0);
   return <details key={c.id} className="order-history-card overflow-hidden rounded-2xl border border-[#e2e9e2] bg-white shadow-sm">
    <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
     <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-[#183b2e]">{t("ऑर्डर","Order","ऑर्डर")} #{String(c.id).slice(-7).toUpperCase()}</b><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{currentStatus}</span></div>
      <p className="mt-1 text-xs text-stone-500">{formatIST(c.created_at)} IST · {shopOrders.length} {t("दुकानें","shops","दुकान")} · {itemCount} {t("आइटम","items","सामान")}</p>
     </div>
     <div className="text-right"><b className="text-base text-[#174c38]">₹{Number(c.total_amount).toFixed(2)}</b><p className="mt-1 text-xs font-semibold text-[#174c38]">{t("विवरण देखें","View details","विवरण देखीं")} ↓</p></div>
    </summary>
    <div className="border-t border-[#edf1ed] bg-[#fbfcfa] p-4 sm:p-5">
     <div className="mb-4 rounded-xl border border-[#dcebdd] bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{t("अभी की स्थिति","Latest order status","अभी के स्थिति")}</p>
      {shopOrders.length>1?<div className="mt-2 space-y-2">{shopOrders.map((o:any)=><div key={o.id} className="flex flex-wrap justify-between gap-2 text-sm"><span className="font-medium text-stone-700">{o.shops?.name??t("दुकान","Shop","दुकान")}</span><b className="text-emerald-800">{statusText(o.status)}</b></div>)}</div>:<p className="mt-1 text-lg font-bold text-emerald-800">{currentStatus}</p>}
      <p className="mt-2 text-xs text-stone-500">{t("समय भारतीय मानक समय (IST) में दिखाया गया है।","All times are shown in Indian Standard Time (IST).","सभ समय भारतीय मानक समय (IST) में देखावल गइल बा।")}</p>
     </div>
     <div className="space-y-3">{shopOrders.map((order:any)=><section key={order.id} className="rounded-xl border border-[#e8eee8] bg-white p-4">
      <div className="flex flex-wrap justify-between gap-2"><b className="text-sm text-[#183b2e]">{order.shops?.name??t("दुकान","Shop","दुकान")}</b><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">{statusText(order.status)}</span></div>
      <ul className="mt-3 space-y-2 text-sm text-stone-700">{(order.order_items??[]).map((item:any,i:number)=><li key={i} className="flex justify-between gap-3"><span>{item.product_name_snapshot} · {item.quantity} {item.unit_snapshot}</span><b className="whitespace-nowrap">₹{Number(item.line_total).toFixed(2)}</b></li>)}</ul>
      <p className="mt-3 border-t pt-2 text-right text-sm font-semibold text-[#174c38]">{t("दुकान का कुल:","Shop subtotal:","दुकान के कुल:")} ₹{Number(order.subtotal).toFixed(2)}</p>
     </section>)}</div>
     <div className="mt-4 rounded-xl border border-[#e8eee8] bg-white p-4 text-sm"><div className="flex justify-between"><span>{t("सामान","Items","सामान")}</span><b>₹{Number(c.subtotal).toFixed(2)}</b></div><div className="mt-2 flex justify-between"><span>Haat Bazaar Coins discount</span><b>-₹{Number(c.wallet_discount??0).toFixed(2)}</b></div><div className="mt-2 flex justify-between"><span>{t("डिलीवरी (एक बार)","Delivery (once)","डिलीवरी (एक बेर)")}</span><b>₹{Number(c.delivery_charge).toFixed(2)}</b></div><div className="mt-3 flex justify-between border-t pt-3 text-base font-bold text-[#174c38]"><span>{t("कुल · Cash on Delivery","Total · Cash on Delivery","कुल · Cash on Delivery")}</span><b>₹{Number(c.total_amount).toFixed(2)}</b></div></div>
    </div>
   </details>;
  })}</div>
  <section className="mt-7 rounded-2xl border bg-white p-5"><h2 className="text-lg font-bold text-[#183b2e]">{t("पर्चे से दवा के अनुरोध","Prescription medicine requests","पर्चा से दवाई के अनुरोध")}</h2>
   {!prescriptionOrders.length&&<p className="mt-2 text-sm text-stone-500">{t("अभी कोई prescription request नहीं है।","No prescription requests yet.","अभी कवनो पर्चा अनुरोध नइखे।")}</p>}
   <div className="mt-4 space-y-3">{prescriptionOrders.map((o:any)=><details key={o.id} className="rounded-xl border p-4"><summary className="flex cursor-pointer list-none flex-wrap justify-between gap-2"><div><b>{o.shops?.name??"Medical shop"}</b><p className="mt-1 text-xs text-stone-500">{formatIST(o.created_at)} IST</p></div><span className="text-xs font-semibold text-emerald-800">{statusText(o.status)}</span></summary>
    <div className="mt-3 border-t pt-3"><p className="text-sm">{o.customer_note||"No additional medicine details."}</p>{o.shop_note&&<p className="mt-1 text-sm text-stone-600">Pharmacy note: {o.shop_note}</p>}{o.prescriptionUrl&&<a href={o.prescriptionUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-[#174c38] underline">Prescription photo</a>}{o.status==="quote_ready"&&<><div className="mt-3 space-y-1 border-t pt-3 text-sm"><div className="flex justify-between"><span>Medicine total</span><b>₹{Number(o.quote_subtotal).toFixed(2)}</b></div><div className="flex justify-between"><span>Delivery charge</span><b>₹{Number(o.delivery_charge).toFixed(2)}</b></div><div className="flex justify-between text-base font-bold text-[#174c38]"><span>Total payable (COD)</span><b>₹{Number(o.total_amount).toFixed(2)}</b></div></div><form action={confirmPrescriptionOrder} className="mt-3"><input type="hidden" name="orderId" value={o.id}/><button className="rounded-lg bg-[#174c38] px-4 py-2 text-sm font-semibold text-white">Confirm this medicine order</button></form></>}</div>
   </details>)}</div>
  </section>
 </div></main>;
}
