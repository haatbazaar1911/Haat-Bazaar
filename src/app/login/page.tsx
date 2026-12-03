"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, ShieldCheck, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Step = "details" | "otp";
type AuthMode = "login" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<Step>("details");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [locale,setLocale]=useState<"hi"|"en"|"bho">("en");
  useEffect(()=>{const apply=()=>{const saved=window.localStorage.getItem("haat-bazaar-locale");if(saved==="en"||saved==="bho"||saved==="hi")setLocale(saved);};apply();window.addEventListener("haat-bazaar-locale-change",apply);return()=>window.removeEventListener("haat-bazaar-locale-change",apply);},[]);
  const t=(hi:string,en:string,bho:string)=>locale==="hi"?hi:locale==="bho"?bho:en;

  async function sendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const normalizedEmail = email.trim().toLowerCase();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: mode === "signup",
          ...(mode === "signup" ? { data: { full_name: fullName.trim() } } : {}),
        },
      });
      if (otpError) throw otpError;
      setEmail(normalizedEmail);
      setStep("otp");
      setMessage(t("आपके ईमेल पर OTP भेज दिया गया है। अपना Inbox और Spam फ़ोल्डर देखें।","An OTP has been sent to your email. Check your Inbox and Spam folder.","रउरा ईमेल पर OTP भेजल गइल बा। Inbox आ Spam फोल्डर देखीं।"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("OTP भेजा नहीं जा सका।","Could not send OTP.","OTP ना भेजल जा सकल।"));
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: otp.trim(),
        type: "email",
      });
      if (verifyError) throw verifyError;
      if (!data.user) throw new Error(t("आपका अकाउंट सत्यापित नहीं हो सका।","Your account could not be verified.","रउरा अकाउंट सत्यापित ना हो सकल।"));

      const verifiedName = mode === "signup" ? fullName.trim() : String(data.user.user_metadata?.full_name ?? "");
      const { data: existingProfile, error: lookupError } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", data.user.id)
        .maybeSingle();
      if (lookupError) throw lookupError;

      // Preserve the saved name on returning-user login.
      const profilePayload = {
        ...(verifiedName ? { full_name: verifiedName } : {}),
        preferred_language: locale as "en" | "hi" | "bho",
      };
      const profileResult = existingProfile
        ? await supabase.from("profiles").update(profilePayload).eq("id", data.user.id)
        : await supabase.from("profiles").insert({
            id: data.user.id,
            full_name: verifiedName || data.user.email?.split("@")[0] || "Customer",
            preferred_language: locale as "en" | "hi" | "bho",
          });
      if (profileResult.error) throw profileResult.error;

      // Route the verified owner directly to the protected admin dashboard.
      // The server-side /admin guard still validates the signed app_metadata role.
      const requested = new URLSearchParams(window.location.search).get("next");
      const isAdmin = data.user.app_metadata?.role === "admin";
      const destination = isAdmin
        ? "/admin"
        : requested && requested.startsWith("/") && !requested.startsWith("//")
          ? requested
          : "/";
      router.replace(destination);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("OTP सत्यापित नहीं हो सका।","OTP verification failed.","OTP सत्यापन ना हो सकल।"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link href="/" className="back-link"><ArrowLeft size={16} /> {t("बाज़ार पर वापस जाएँ","Back to marketplace","बाजार में वापस जाईं")}</Link>
        <div className="auth-brand">
          <span className="brand-mark">हात</span>
          <div><b>Haat Bazaar</b><small>Apne Bazaar Se, Apne Ghar Tak</small></div>
        </div>
        <span className="eyebrow">{t("ईमेल से सुरक्षित लॉगिन","Secure email access","ईमेल से सुरक्षित पहुँच")}</span>
        {step === "details" && <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1" role="tablist" aria-label="Account access">
          <button type="button" role="tab" aria-selected={mode === "login"} className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${mode === "login" ? "bg-white text-[#174c38] shadow-sm" : "text-stone-600"}`} onClick={() => { setMode("login"); setFullName(""); setError(""); setMessage(""); }}>{t("लॉगिन","Login","लॉगिन")}</button>
          <button type="button" role="tab" aria-selected={mode === "signup"} className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${mode === "signup" ? "bg-white text-[#174c38] shadow-sm" : "text-stone-600"}`} onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>{t("नया अकाउंट","Sign up","नया अकाउंट")}</button>
        </div>}
        <h1>{step === "details" ? (mode === "login" ? t("अपने अकाउंट में लॉगिन करें","Login to your account","आपन अकाउंट में लॉगिन करीं") : t("नया अकाउंट बनाएँ","Create a new account","नया अकाउंट बनाईं")) : t("ईमेल OTP दर्ज करें","Enter email OTP","ईमेल OTP डालीं")}</h1>
        <p className="muted">{step === "details" ? (mode === "login" ? t("पहले से अकाउंट है? अपना रजिस्टर्ड ईमेल डालें। नाम दोबारा भरने की जरूरत नहीं है।","Already have an account? Enter your registered email. No need to enter your name again.","पहिले से अकाउंट बा? रजिस्टर्ड ईमेल डालीं। नाम फेर भरे के जरूरत नइखे।") : t("पहली बार Haat Bazaar इस्तेमाल कर रहे हैं? अपना नाम और ईमेल डालकर अकाउंट बनाएँ।","New to Haat Bazaar? Enter your name and email to create an account.","पहिला बेर Haat Bazaar इस्तेमाल करतानी? नाम आ ईमेल डाल के अकाउंट बनाईं।")) : t("अपने ईमेल पर भेजा गया OTP दर्ज करें।","Enter the OTP sent to your email.","ईमेल पर भेजल OTP डालीं।")}</p>

        {step === "details" ? (
          <form onSubmit={sendOtp}>
            {mode === "signup" && <>
              <label htmlFor="fullName">{t("आपका पूरा नाम","Full name","रउरा पूरा नाम")}</label>
              <div className="auth-input-wrap"><UserRound size={17} /><input id="fullName" type="text" autoComplete="name" placeholder={t("जैसे: राहुल कुमार","e.g. Rahul Kumar","जइसे: राहुल कुमार")} value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={80} /></div>
            </>}
            <label htmlFor="email">{t("ईमेल पता","Email address","ईमेल पता")}</label>
            <div className="auth-input-wrap"><Mail size={17} /><input id="email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} /></div>
            <button className="checkout-button" disabled={busy}>{busy ? t("OTP भेज रहे हैं…","Sending OTP…","OTP भेजत बानी…") : mode === "login" ? t("लॉगिन OTP भेजें","Send login OTP","लॉगिन OTP भेजीं") : t("अकाउंट बनाएँ और OTP भेजें","Create account and send OTP","अकाउंट बनाईं आ OTP भेजीं")}</button>
          </form>
        ) : (
          <form onSubmit={verifyOtp}>
            <p className="muted">{t("OTP भेजा गया:","OTP sent to:","OTP भेजल गइल:")} <b>{email}</b></p>
            <label htmlFor="otp">{t("ईमेल से मिला OTP","Email OTP","ईमेल पर मिलल OTP")}</label>
            <input id="otp" inputMode="numeric" autoComplete="one-time-code" placeholder={t("6 अंकों का OTP","6-digit OTP","6 अंक के OTP")} value={otp} onChange={(event) => setOtp(event.target.value)} required pattern="[0-9]{6}" minLength={6} maxLength={6} />
            <button className="checkout-button" disabled={busy}>{busy ? t("सत्यापित कर रहे हैं…","Verifying…","सत्यापित करत बानी…") : t("सत्यापित करें और आगे बढ़ें","Verify and continue","सत्यापित करीं आ आगे बढ़ीं")}</button>
            <button type="button" className="text-button" onClick={() => { setStep("details"); setOtp(""); setMessage(""); }}>{t("ईमेल या नाम बदलें","Change email or name","ईमेल या नाम बदलीं")}</button>
          </form>
        )}

        {message && <p className="success-message" role="status">{message}</p>}
        {error && <p className="error-message" role="alert">{error}</p>}
        <div className="auth-foot"><ShieldCheck size={16} /> OTP सत्यापन के बाद ही प्रोफ़ाइल बनेगी। ईमेल OTP भेजने के लिए Supabase Auth Email/SMTP सेटिंग चालू होनी चाहिए।</div>
      </section>
    </main>
  );
}
