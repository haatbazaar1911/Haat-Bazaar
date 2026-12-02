"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, ShieldCheck, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Step = "details" | "otp";

export default function LoginPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<Step>("details");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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
          shouldCreateUser: true,
          data: { full_name: fullName.trim() },
        },
      });
      if (otpError) throw otpError;
      setEmail(normalizedEmail);
      setStep("otp");
      setMessage("आपके ईमेल पर OTP भेज दिया गया है। अपना Inbox और Spam फ़ोल्डर देखें।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP भेजा नहीं जा सका।");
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
      if (!data.user) throw new Error("आपका अकाउंट सत्यापित नहीं हो सका।");

      const verifiedName = fullName.trim() || String(data.user.user_metadata?.full_name ?? "");
      const { data: existingProfile, error: lookupError } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", data.user.id)
        .maybeSingle();
      if (lookupError) throw lookupError;

      const profilePayload = {
        full_name: verifiedName,
        preferred_language: "hi" as const,
      };
      const profileResult = existingProfile
        ? await supabase.from("profiles").update(profilePayload).eq("id", data.user.id)
        : await supabase.from("profiles").insert({ id: data.user.id, ...profilePayload });
      if (profileResult.error) throw profileResult.error;

      const requested = new URLSearchParams(window.location.search).get("next");
      const destination = requested && requested.startsWith("/") && !requested.startsWith("//")
        ? requested
        : "/";
      router.replace(destination);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP सत्यापित नहीं हो सका।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link href="/" className="back-link"><ArrowLeft size={16} /> बाज़ार पर वापस जाएँ</Link>
        <div className="auth-brand">
          <span className="brand-mark">ह</span>
          <div><b>Haat Bazaar</b><small>Apne Bazaar Se, Apne Ghar Tak</small></div>
        </div>
        <span className="eyebrow">ईमेल से सुरक्षित लॉगिन</span>
        <h1>{step === "details" ? "अपना अकाउंट बनाएँ या लॉगिन करें" : "ईमेल OTP दर्ज करें"}</h1>
        <p className="muted">अपना नाम और ईमेल दर्ज करें। पहली बार OTP सत्यापित करने पर आपका अकाउंट सक्रिय होगा; अगली बार इसी ईमेल से लॉगिन कर सकेंगे।</p>

        {step === "details" ? (
          <form onSubmit={sendOtp}>
            <label htmlFor="fullName">आपका पूरा नाम</label>
            <div className="auth-input-wrap"><UserRound size={17} /><input id="fullName" type="text" autoComplete="name" placeholder="जैसे: राहुल कुमार" value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={80} /></div>
            <label htmlFor="email">ईमेल पता</label>
            <div className="auth-input-wrap"><Mail size={17} /><input id="email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} /></div>
            <button className="checkout-button" disabled={busy}>{busy ? "OTP भेज रहे हैं…" : "ईमेल पर OTP भेजें"}</button>
          </form>
        ) : (
          <form onSubmit={verifyOtp}>
            <p className="muted">OTP भेजा गया: <b>{email}</b></p>
            <label htmlFor="otp">ईमेल से मिला OTP</label>
            <input id="otp" inputMode="numeric" autoComplete="one-time-code" placeholder="6 अंकों का OTP" value={otp} onChange={(event) => setOtp(event.target.value)} required pattern="[0-9]{6}" minLength={6} maxLength={6} />
            <button className="checkout-button" disabled={busy}>{busy ? "सत्यापित कर रहे हैं…" : "सत्यापित करें और आगे बढ़ें"}</button>
            <button type="button" className="text-button" onClick={() => { setStep("details"); setOtp(""); setMessage(""); }}>ईमेल या नाम बदलें</button>
          </form>
        )}

        {message && <p className="success-message" role="status">{message}</p>}
        {error && <p className="error-message" role="alert">{error}</p>}
        <div className="auth-foot"><ShieldCheck size={16} /> OTP सत्यापन के बाद ही प्रोफ़ाइल बनेगी। ईमेल OTP भेजने के लिए Supabase Auth Email/SMTP सेटिंग चालू होनी चाहिए।</div>
      </section>
    </main>
  );
}
