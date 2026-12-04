"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Haat Bazaar global application error:", error);
  }, [error]);

  return (
    <html lang="hi">
      <body style={{ margin: 0, minHeight: "100vh", background: "#f4f6f8", color: "#172b20", fontFamily: "Arial, sans-serif", display: "grid", placeItems: "center", padding: 20 }}>
        <main style={{ width: "100%", maxWidth: 440, boxSizing: "border-box", padding: 28, borderRadius: 22, border: "1px solid #e2e8e5", background: "#fff", boxShadow: "0 12px 40px rgba(15,23,42,.08)", textAlign: "center" }}>
          <div style={{ margin: "0 auto 16px", width: 56, height: 56, borderRadius: 16, display: "grid", placeItems: "center", background: "#174c38", color: "#fff", fontSize: 25, fontWeight: 800 }}>हात</div>
          <p style={{ margin: 0, color: "#15803d", fontWeight: 800, letterSpacing: ".12em", fontSize: 12 }}>HAAT BAZAAR</p>
          <h1 style={{ margin: "12px 0 8px", fontSize: 24 }}>पेज लोड नहीं हो पाया</h1>
          <p style={{ margin: "0 0 22px", color: "#64748b", lineHeight: 1.65 }}>कनेक्शन या पेज में थोड़ी देर की समस्या हो सकती है। दोबारा कोशिश करें।</p>
          {error.digest ? <p style={{ color: "#94a3b8", fontSize: 11 }}>Reference: {error.digest}</p> : null}
          <div style={{ display: "grid", gap: 10 }}>
            <button onClick={() => reset()} style={{ border: 0, borderRadius: 12, padding: "13px 18px", background: "#15803d", color: "#fff", fontWeight: 800, cursor: "pointer" }}>फिर कोशिश करें</button>
            <button onClick={() => window.location.reload()} style={{ border: "1px solid #dbe5df", borderRadius: 12, padding: "12px 18px", background: "#f8fafc", color: "#14532d", fontWeight: 700, cursor: "pointer" }}>पेज दोबारा खोलें</button>
            <Link href="/" style={{ color: "#166534", fontWeight: 700, padding: 8 }}>बाज़ार पर लौटें</Link>
          </div>
        </main>
      </body>
    </html>
  );
}
