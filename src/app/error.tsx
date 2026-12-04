"use client";

import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">HAAT BAZAAR</span>
        <h1>कुछ गड़बड़ हो गई</h1>
        <p className="muted">पेज लोड नहीं हो पाया। दोबारा कोशिश करें या बाज़ार पर लौटें।</p>
        {error.digest ? <p className="muted">Reference: {error.digest}</p> : null}
        <div className="flex flex-wrap justify-center gap-3"><button className="checkout-button" onClick={() => reset()}>फिर कोशिश करें</button><button className="text-button" onClick={() => window.location.reload()}>पेज दोबारा खोलें</button></div>
        <Link href="/" className="text-button" style={{ display: "block", textAlign: "center" }}>बाज़ार पर लौटें</Link>
      </section>
    </main>
  );
}
