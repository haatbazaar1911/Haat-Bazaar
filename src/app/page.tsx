"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, MapPin, Search, ShoppingBasket, Store, Truck, X, Plus, Minus, ChevronDown, Languages } from "lucide-react";

type Shop = { id: string; name: string; price: number; available: boolean; };
type Product = { id: string; name: string; en: string; category: string; emoji: string; unit: string; shops: Shop[]; };
const products: Product[] = [
  { id:"potato",name:"आलू",en:"Potato",category:"सब्ज़ियाँ",emoji:"🥔",unit:"kg",shops:[{id:"s1",name:"राम किराना स्टोर",price:22,available:true},{id:"s2",name:"गुप्ता जनरल स्टोर",price:24,available:true},{id:"s3",name:"अपना किसान बाजार",price:20,available:true}]},
  { id:"onion",name:"प्याज़",en:"Onion",category:"सब्ज़ियाँ",emoji:"🧅",unit:"kg",shops:[{id:"s1",name:"राम किराना स्टोर",price:30,available:true},{id:"s2",name:"गुप्ता जनरल स्टोर",price:28,available:true}]},
  { id:"tomato",name:"टमाटर",en:"Tomato",category:"सब्ज़ियाँ",emoji:"🍅",unit:"kg",shops:[{id:"s1",name:"राम किराना स्टोर",price:26,available:true},{id:"s3",name:"अपना किसान बाजार",price:24,available:true}]},
  { id:"rice",name:"बासमती चावल",en:"Basmati Rice",category:"अनाज",emoji:"🍚",unit:"kg",shops:[{id:"s2",name:"गुप्ता जनरल स्टोर",price:85,available:true},{id:"s1",name:"राम किराना स्टोर",price:89,available:true}]},
  { id:"milk",name:"दूध",en:"Milk",category:"डेयरी",emoji:"🥛",unit:"litre",shops:[{id:"s2",name:"गुप्ता जनरल स्टोर",price:58,available:true},{id:"s3",name:"अपना किसान बाजार",price:60,available:true}]},
  { id:"banana",name:"केला",en:"Banana",category:"फल",emoji:"🍌",unit:"dozen",shops:[{id:"s3",name:"अपना किसान बाजार",price:48,available:true}]},
  { id:"flour",name:"आटा",en:"Wheat Flour",category:"किराना",emoji:"🌾",unit:"kg",shops:[{id:"s1",name:"राम किराना स्टोर",price:36,available:true},{id:"s2",name:"गुप्ता जनरल स्टोर",price:38,available:true}]},
  { id:"chilli",name:"लाल मिर्च",en:"Red Chilli",category:"मसाले",emoji:"🌶️",unit:"100 g",shops:[{id:"s2",name:"गुप्ता जनरल स्टोर",price:32,available:true}]},
];
const categories = ["सभी","सब्ज़ियाँ","फल","अनाज","किराना","डेयरी","मसाले"];
type CartLine = { product: Product; shop: Shop; quantity: number };

export default function HomePage() {
  const [search,setSearch]=useState("");
  const [category,setCategory]=useState("सभी");
  const [selected,setSelected]=useState<Product|null>(null);
  const [cart,setCart]=useState<CartLine[]>([]);
  const [market,setMarket]=useState("अपना बाज़ार चुनें");
  const [marketOpen,setMarketOpen]=useState(false);
  const [cartOpen,setCartOpen]=useState(false);
  const [language,setLanguage]=useState("हिन्दी");
  const filtered=useMemo(()=>products.filter(p=>(category==="सभी"||p.category===category)&&[p.name,p.en,...p.shops.map(s=>s.name)].join(" ").toLowerCase().includes(search.toLowerCase())),[search,category]);
  const subtotal=cart.reduce((sum,line)=>sum+line.shop.price*line.quantity,0);
  const add=(product:Product,shop:Shop)=>{setCart(current=>{const found=current.find(x=>x.product.id===product.id&&x.shop.id===shop.id);return found?current.map(x=>x===found?{...x,quantity:x.quantity+1}:x):[...current,{product,shop,quantity:1}];});setSelected(null);};
  const changeQty=(index:number,delta:number)=>setCart(current=>current.map((x,i)=>i===index?{...x,quantity:Math.max(0,x.quantity+delta)}:x).filter(x=>x.quantity>0));
  return <main className="min-h-screen">
    <header className="topbar"><div className="container nav-inner">
      <Link href="/" className="brand"><span className="brand-mark">ह</span><span>Haat <b>Bazaar</b><small>Apne Bazaar Se, Apne Ghar Tak</small></span></Link>
      <div className="market-wrap"><button className="market-pill" onClick={()=>setMarketOpen(!marketOpen)}><MapPin size={16}/><span><small>आपका बाज़ार</small><b>{market}</b></span><ChevronDown size={14}/></button>{marketOpen&&<div className="market-menu">{["अपना बाज़ार चुनें","मुख्य बाज़ार","स्टेशन रोड बाज़ार","गाँव का हाट"].map(m=><button key={m} onClick={()=>{setMarket(m);setMarketOpen(false)}}>{m}</button>)}</div>}</div>
      <nav className="desktop-nav"><a href="#categories">श्रेणियाँ</a><a href="#products">सामान</a><Link href="/shop">दुकानदार</Link><Link href="/admin">Admin</Link></nav>
      <button className="login-button" onClick={()=>setCartOpen(true)}>कार्ट ({cart.reduce((n,x)=>n+x.quantity,0)})</button>
    </div></header>
    <section className="hero container"><div className="hero-copy"><span className="eyebrow">आपके अपने बाज़ार से</span><h1>आपके गाँव का बाज़ार,<br/><em>अब आपके घर तक।</em></h1><p>अपने आसपास की दुकानों से रोज़मर्रा का सामान चुनें। कीमत की तुलना करें और अपनी पसंद की दुकान से मँगाएँ।</p>
      <div className="searchbar"><Search size={19}/><input aria-label="सामान खोजें" value={search} onChange={e=>setSearch(e.target.value)} placeholder="क्या मँगाना चाहते हैं? जैसे आलू, चावल..."/><button onClick={()=>document.getElementById("products")?.scrollIntoView({behavior:"smooth"})}>खोजें</button></div>
      <div className="hero-note"><span>✓ अपने बाज़ार की दुकानें</span><span>✓ एक ही जगह कीमतों की तुलना</span></div></div>
      <div className="hero-art" aria-label="Local grocery market illustration"><div className="sun"/><div className="basket">🧺</div><div className="produce p1">🥬</div><div className="produce p2">🍅</div><div className="produce p3">🥕</div><div className="produce p4">🍌</div><div className="art-caption">ताज़ा सामान • अपने दुकानदार</div></div>
    </section>
    <section id="categories" className="container section"><div className="section-heading"><div><span className="eyebrow">अपनी पसंद चुनें</span><h2>सामान की श्रेणियाँ</h2></div></div><div className="category-grid">{categories.slice(1).map((c,i)=><button className={"category-card "+(category===c?"category-active":"")} key={c} onClick={()=>setCategory(category===c?"सभी":c)}><span>{["🥬","🍎","🌾","🛒","🥛","🌶️"][i]}</span><b>{c}</b></button>)}</div></section>
    <section id="products" className="container section"><div className="section-heading"><div><span className="eyebrow">अपने बाज़ार में उपलब्ध</span><h2>लोकप्रिय सामान</h2><p className="muted">एक सामान, कई दुकानें — अपनी पसंद और कीमत चुनें।</p></div><span className="muted">{filtered.length} सामान</span></div>
      <div className="product-grid">{filtered.map(p=><article className="product-card" key={p.id}><div className="product-visual"><span>{p.emoji}</span><small>{p.shops.length} दुकानें</small></div><div className="product-info"><h3>{p.name}</h3><p>{p.en} · {p.unit}</p><div className="price-row"><strong>₹{Math.min(...p.shops.map(s=>s.price))}<small> से शुरू</small></strong><button onClick={()=>setSelected(p)}>दुकानें देखें</button></div></div></article>)}</div>
      {filtered.length===0&&<p className="empty-state">इस खोज में सामान नहीं मिला। दूसरा नाम आज़माएँ।</p>}
    </section>
    <section className="container service-strip"><div><ShoppingBasket/><span><b>एक आसान ऑर्डर</b><small>कई दुकानों से सामान चुनें</small></span></div><div><Store/><span><b>अपने स्थानीय दुकानदार</b><small>अपने बाज़ार की दुकानें</small></span></div><div><Truck/><span><b>घर तक डिलीवरी</b><small>शुरुआत में COD सुविधा</small></span></div></section>
    <footer className="footer"><div className="container footer-inner"><b>Haat Bazaar</b><span>Apne Bazaar Se, Apne Ghar Tak.</span><span>स्थानीय बाज़ार को डिजिटल बनाने की पहल।</span><Link href="/delivery">डिलीवरी पार्टनर</Link></div></footer>
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><section className="choice-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">दुकान और कीमत चुनें</span><h2>{selected.emoji} {selected.name} <small>({selected.en})</small></h2></div><button className="icon-button" onClick={()=>setSelected(null)} aria-label="Close"><X/></button></div><p className="muted">आप इस सामान को किस दुकान से लेना चाहेंगे?</p>{selected.shops.map(s=><div className="shop-choice" key={s.id}><div><b>{s.name}</b><small>{s.available?"उपलब्ध":"अभी उपलब्ध नहीं"}</small></div><strong>₹{s.price}/{selected.unit}</strong><button disabled={!s.available} onClick={()=>add(selected,s)}>कार्ट में डालें</button></div>)}</section></div>}
    {cartOpen&&<div className="modal-backdrop" onClick={()=>setCartOpen(false)}><section className="cart-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">आपका ऑर्डर</span><h2>मेरा कार्ट</h2></div><button className="icon-button" onClick={()=>setCartOpen(false)} aria-label="Close"><X/></button></div>
      {cart.length===0?<p className="muted">आपका कार्ट अभी खाली है। सामान चुनने के लिए दुकानें देखें।</p>:<>{cart.map((line,i)=><div className="cart-line" key={line.product.id+line.shop.id}><div><b>{line.product.name} · {line.shop.name}</b><small>₹{line.shop.price}/{line.product.unit}</small></div><div className="quantity"><button onClick={()=>changeQty(i,-1)}><Minus size={13}/></button><b>{line.quantity}</b><button onClick={()=>changeQty(i,1)}><Plus size={13}/></button></div><strong>₹{line.shop.price*line.quantity}</strong></div>)}<div className="cart-total"><span>सामान का कुल</span><b>₹{subtotal.toFixed(2)}</b></div><div className="cart-total"><span>डिलीवरी (एक बार प्रति checkout)</span><b>₹25</b></div><div className="cart-total grand"><span>कुल</span><b>₹{(subtotal+25).toFixed(2)}</b></div><p className="muted">डेमो कार्ट: वास्तविक ऑर्डर, भुगतान और पता जोड़ने के लिए बैकएंड कनेक्शन बाकी है।</p></>}
      <button className="checkout-button" onClick={()=>setCartOpen(false)}>जारी रखें</button></section></div>}
  </main>;
}
