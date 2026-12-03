"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, CheckCircle2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type IncomingOrder={id:string;subtotal:number;created_at:string};
export default function ShopOrderNotifications({shopIds}:{shopIds:string[]}){
 const router=useRouter();
 const [incoming,setIncoming]=useState<IncomingOrder|null>(null);
 const shopKey=shopIds.join(",");
 useEffect(()=>{
  if(!shopKey)return;
  const supabase=createClient();
  const channels=shopKey.split(",").filter(Boolean).map(shopId=>
   supabase.channel("shop-order-alert-"+shopId)
    .on("postgres_changes",{event:"INSERT",schema:"public",table:"orders",filter:"shop_id=eq."+shopId},(payload)=>{
     const row=payload.new as Record<string,unknown>;
     setIncoming({id:String(row.id),subtotal:Number(row.subtotal??0),created_at:String(row.created_at??new Date().toISOString())});
     router.refresh();
    }).subscribe()
  );
  return()=>{channels.forEach(channel=>{void supabase.removeChannel(channel);});};
 },[shopKey,router]);
 if(!incoming)return null;
 return <div className="shop-order-alert" role="alert" aria-live="assertive">
  <div className="shop-order-alert-icon"><BellRing size={23}/></div>
  <div className="shop-order-alert-copy">
   <b>New order received!</b>
   <strong>Order #{incoming.id.slice(0,8).toUpperCase()} · ₹{incoming.subtotal.toFixed(2)}</strong>
   <span>A customer has placed an order for your shop. Please open your dashboard and accept or update it.</span>
   <a href="#orders" onClick={()=>setIncoming(null)}>View order in dashboard</a>
  </div>
  <button type="button" aria-label="Dismiss order notification" onClick={()=>setIncoming(null)}><X size={18}/></button>
 </div>;
}
