"use client";

import { useState } from "react";

type Props={code:string;label?:string;className?:string};

export default function ReferralShareButton({code,label="Refer & Earn",className=""}:Props){
 const [message,setMessage]=useState("");
 async function share(){
  if(!code){setMessage("Your personal referral link is being prepared. Please refresh and try again.");return;}
  const url=new URL("/",window.location.origin);
  url.searchParams.set("ref",code);
  const referralUrl=url.toString();
  const text="Join me on Haat Bazaar! Shop from your local bazaar and get ₹100 Haat Bazaar Coins on your first order. I’ll get ₹100 too. Apne Bazaar Se, Apne Ghar Tak.";
  try{
   if(typeof navigator.share==="function"){
    await navigator.share({title:"Haat Bazaar – Refer & Earn ₹100",text,url:referralUrl});
   }else{
    await navigator.clipboard.writeText(`Haat Bazaar – Refer & Earn ₹100\n\n${text}\n\n${referralUrl}`);
    setMessage("Your personal referral message and link have been copied. Share it with your friend!");
   }
  }catch(error){
   if(error instanceof Error&&error.name!=="AbortError"){
    try{await navigator.clipboard.writeText(`Haat Bazaar – Refer & Earn ₹100\n\n${text}\n\n${referralUrl}`);setMessage("Your referral link has been copied. Share it with your friend!");}
    catch{setMessage("Unable to open sharing. Please try again.");}
   }
  }
 }
 return <div className="inline-flex flex-col items-start gap-1">
  <button type="button" onClick={share} className={className}>{label}</button>
  {message&&<span role="status" className="text-xs text-[#174c38]">{message}</span>}
 </div>;
}
