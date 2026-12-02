"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [phone,setPhone]=useState("");
  const [otp,setOtp]=useState("");
  const [step,setStep]=useState<"phone"|"otp">("phone");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  async function sendOtp(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try{
      const supabase=createClient();
      const normalized=phone.replace(/[\s-]/g,"");
      const {error}=await supabase.auth.signInWithOtp({phone:normalized,options:{channel:"sms"}});
      if(error)throw error;
      setPhone(normalized);setStep("otp");setMessage("OTP भेज दिया गया है। कृपया अपना SMS देखें।");
    }catch(err){setError(err instanceof Error?err.message:"OTP भेजा नहीं जा सका।")}
    finally{setBusy(false)}
  }
  async function verifyOtp(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try{
      const supabase=createClient();
      const {data,error}=await supabase.auth.verifyOtp({phone,token:otp,type:"sms"});
      if(error)throw error;
      if(data.user){
        await supabase.from("profiles").upsert({id:data.user.id,phone,full_name:"",preferred_language:"hi"},{onConflict:"id",ignoreDuplicates:true});
      }
      window.location.assign("/");
    }catch(err){setError(err instanceof Error?err.message:"OTP सत्यापित नहीं हो सका।")}
    finally{setBusy(false)}
  }
  return <main className="auth-page"><section className="auth-card"><Link href="/" className="back-link"><ArrowLeft size={16}/> बाज़ार पर वापस जाएँ</Link><div className="auth-brand"><span className="brand-mark">ह</span><div><b>Haat Bazaar</b><small>Apne Bazaar Se, Apne Ghar Tak</small></div></div><span className="eyebrow">सुरक्षित लॉगिन</span><h1>{step==="phone"?"अपने मोबाइल से जुड़ें":"OTP दर्ज करें"}</h1><p className="muted">ऑर्डर करने और अपने ऑर्डर देखने के लिए मोबाइल नंबर सत्यापित करें।</p>
    {step==="phone"?<form onSubmit={sendOtp}><label htmlFor="phone">मोबाइल नंबर</label><input id="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={phone} onChange={e=>setPhone(e.target.value)} required minLength={10}/><button className="checkout-button" disabled={busy}>{busy?"भेज रहे हैं…":"OTP भेजें"}</button></form>:<form onSubmit={verifyOtp}><label htmlFor="otp">SMS से मिला OTP</label><input id="otp" inputMode="numeric" autoComplete="one-time-code" placeholder="6 अंकों का OTP" value={otp} onChange={e=>setOtp(e.target.value)} required minLength={6} maxLength={8}/><button className="checkout-button" disabled={busy}>{busy?"जाँच रहे हैं…":"लॉगिन करें"}</button><button type="button" className="text-button" onClick={()=>{setStep("phone");setOtp("");setMessage("")}}>नंबर बदलें</button></form>}
    {message&&<p className="success-message">{message}</p>}{error&&<p className="error-message">{error}</p>}<div className="auth-foot"><ShieldCheck size={16}/> आपका नंबर सुरक्षित रखा जाएगा। OTP SMS सेवा Supabase में configure होनी चाहिए।</div></section></main>;
}
