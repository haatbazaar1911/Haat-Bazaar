import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">404 · HAAT BAZAAR</span>
        <h1>यह पेज नहीं मिला</h1>
        <p className="muted">शायद यह पेज हट गया है या पता बदल गया है।</p>
        <Link href="/" className="checkout-button" style={{ display: "block", textAlign: "center", textDecoration: "none" }}>बाज़ार पर लौटें</Link>
      </section>
    </main>
  );
}
