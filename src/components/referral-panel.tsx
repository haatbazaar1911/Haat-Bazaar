"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ReferralPanel({code,balance,referralCount,referralLink}:{code:string;balance:number;referralCount:number;referralLink:string}) {
 const [enteredCode,setEnteredCode]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const autoApplyStarted=useRef(false);
 const router=useRouter();
 useEffect(()=>{if(autoApplyStarted.current)return;const pending=window.localStorage.getItem("haat-bazaar-pending-referral");if(!pending)return;autoApplyStarted.current=true;(createClient() as any).rpc("apply_referral_code",{p_code:pending}).then(({error}:any)=>{window.localStorage.removeItem("haat-bazaar-pending-referral");if(error){setMessage(error.message);}else{setMessage("Referral code applied. Your ₹100 welcome reward will be added after your first order is placed.");router.refresh();}});},[router]);
 async function applyCode(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setMessage("");
  const {error}=await (createClient() as any).rpc("apply_referral_code",{p_code:enteredCode.trim()});
  setBusy(false);
  if(error){setMessage(error.message);return;}
  setMessage("Referral code applied. Your ₹100 welcome reward will be added after your first order is placed.");
  setEnteredCode("");router.refresh();
 }
 async function share(){
  const shareData={title:"Haat Bazaar",text:"Join me on Haat Bazaar and shop from your local market. Use my referral link:",url:referralLink};
  try{if(navigator.share)await navigator.share(shareData);else{await navigator.clipboard.writeText(referralLink);setMessage("Your referral link has been copied.");}}catch(error){if(error instanceof Error&&error.name!=="AbortError")setMessage("Could not share the link. Please copy it manually.");}
 }
 return <section className="mt-5 rounded-2xl border bg-white p-6">
  <div className="flex flex-wrap items-start justify-between gap-4">
   <div><p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Haat Bazaar Coins</p><h2 className="mt-1 text-3xl font-bold text-[#174c38]">₹{balance.toFixed(2)}</h2><p className="mt-1 text-sm text-stone-500">Your available wallet balance</p></div>
   <div className="rounded-xl bg-[#edf4e8] px-4 py-3 text-right"><b className="block text-xl text-[#174c38]">{referralCount}</b><span className="text-xs text-stone-600">Friends referred</span></div>
  </div>
  <div className="mt-5 rounded-xl border border-[#dce8dc] bg-[#f7fbf6] p-4">
   <h3 className="font-bold text-[#174c38]">Invite a friend. You both get ₹100.</h3>
   <p className="mt-1 text-sm text-stone-600">Share your referral link. When your friend places their first order, ₹100 Haat Bazaar Coins are added to both wallets.</p>
   <div className="mt-3 flex flex-wrap items-center gap-2"><code className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 text-xs">{code}</code><button type="button" onClick={share} className="rounded-lg bg-[#174c38] px-4 py-2 text-sm font-semibold text-white">Share referral link</button></div>
   <p className="mt-2 break-all text-xs text-stone-500">{referralLink}</p>
  </div>
  <form onSubmit={applyCode} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
   <label className="text-sm font-semibold text-stone-700">Have a friend’s referral code?
    <input value={enteredCode} onChange={e=>setEnteredCode(e.target.value.toUpperCase())} maxLength={20} placeholder="Enter referral code" className="mt-1 w-full rounded-lg border p-3 font-normal uppercase"/>
   </label>
   <button disabled={busy||!enteredCode.trim()} className="self-end rounded-lg border border-[#174c38] px-4 py-3 text-sm font-semibold text-[#174c38] disabled:opacity-50">{busy?"Applying…":"Apply code"}</button>
  </form>
  {message&&<p className="mt-3 rounded-lg bg-stone-50 p-3 text-sm text-stone-700">{message}</p>}
  <p className="mt-3 text-xs text-stone-500">You can redeem Haat Bazaar Coins for up to 8% of the product subtotal on each order. Delivery charges are not discounted.</p>
 </section>;
}
