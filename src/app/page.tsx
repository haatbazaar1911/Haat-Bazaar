import Link from "next/link";
import { ArrowRight, MapPin, Search, ShoppingBasket, Store, Truck } from "lucide-react";

const categories = ["सब्ज़ियाँ", "फल", "अनाज", "किराना", "डेयरी", "मसाले"];
const sampleProducts = [
  { name: "आलू", en: "Potato", price: "₹20", unit: "/ kg", shops: 4, emoji: "🥔" },
  { name: "प्याज़", en: "Onion", price: "₹30", unit: "/ kg", shops: 3, emoji: "🧅" },
  { name: "टमाटर", en: "Tomato", price: "₹25", unit: "/ kg", shops: 5, emoji: "🍅" },
  { name: "बासमती चावल", en: "Basmati Rice", price: "₹80", unit: "/ kg", shops: 3, emoji: "🍚" },
];

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="topbar">
        <div className="container nav-inner">
          <Link href="/" className="brand"><span className="brand-mark">ह</span><span>Haat <b>Bazaar</b><small>Apne Bazaar Se, Apne Ghar Tak</small></span></Link>
          <div className="market-pill"><MapPin size={16}/><span><small>आपका बाज़ार</small><b>बाज़ार चुनें</b></span><span>⌄</span></div>
          <nav className="desktop-nav"><a href="#categories">श्रेणियाँ</a><a href="#products">सामान</a><Link href="/shop">दुकानदार</Link></nav>
          <button className="login-button">लॉगिन</button>
        </div>
      </header>

      <section className="hero container">
        <div className="hero-copy">
          <span className="eyebrow">आपके अपने बाज़ार से</span>
          <h1>आपके गाँव का बाज़ार,<br/><em>अब आपके घर तक।</em></h1>
          <p>अपने आसपास की दुकानों से रोज़मर्रा का सामान चुनें। कीमत की तुलना करें और अपनी पसंद की दुकान से मँगाएँ।</p>
          <div className="searchbar"><Search size={19}/><input aria-label="सामान खोजें" placeholder="क्या मँगाना चाहते हैं? जैसे आलू, चावल..."/><button>खोजें</button></div>
          <div className="hero-note"><span>✓ अपने बाज़ार की दुकानें</span><span>✓ एक ही जगह कीमतों की तुलना</span></div>
        </div>
        <div className="hero-art" aria-label="Local grocery market illustration"><div className="sun"/><div className="basket">🧺</div><div className="produce p1">🥬</div><div className="produce p2">🍅</div><div className="produce p3">🥕</div><div className="produce p4">🍌</div><div className="art-caption">ताज़ा सामान • अपने दुकानदार</div></div>
      </section>

      <section id="categories" className="container section"><div className="section-heading"><div><span className="eyebrow">अपनी पसंद चुनें</span><h2>सामान की श्रेणियाँ</h2></div><a href="#products">सभी देखें <ArrowRight size={16}/></a></div><div className="category-grid">{categories.map((c,i)=><button className="category-card" key={c}><span>{["🥬","🍎","🌾","🛒","🥛","🌶️"][i]}</span><b>{c}</b></button>)}</div></section>

      <section id="products" className="container section"><div className="section-heading"><div><span className="eyebrow">अपने बाज़ार में उपलब्ध</span><h2>लोकप्रिय सामान</h2><p className="muted">एक सामान, कई दुकानें — अपनी पसंद और कीमत चुनें।</p></div><a href="#products">और सामान देखें <ArrowRight size={16}/></a></div><div className="product-grid">{sampleProducts.map(p=><article className="product-card" key={p.en}><div className="product-visual"><span>{p.emoji}</span><small>{p.shops} दुकानें</small></div><div className="product-info"><h3>{p.name}</h3><p>{p.en}</p><div className="price-row"><strong>{p.price}<small>{p.unit}</small></strong><button>दुकानें देखें</button></div></div></article>)}</div></section>

      <section className="container service-strip"><div><ShoppingBasket/><span><b>एक आसान ऑर्डर</b><small>कई दुकानों से सामान चुनें</small></span></div><div><Store/><span><b>अपने स्थानीय दुकानदार</b><small>अपने बाज़ार की दुकानें</small></span></div><div><Truck/><span><b>घर तक डिलीवरी</b><small>शुरुआत में COD सुविधा</small></span></div></section>
      <footer className="footer"><div className="container footer-inner"><b>Haat Bazaar</b><span>Apne Bazaar Se, Apne Ghar Tak.</span><span>स्थानीय बाज़ार को डिजिटल बनाने की पहल।</span></div></footer>
    </main>
  );
}