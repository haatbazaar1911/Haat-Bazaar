"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Search, ShoppingBasket, Store, Truck, X, Plus, Minus, ChevronDown } from "lucide-react";
import { createClient } from "@/lib/supabase/client";\nimport MedicalAssistance from "@/components/medical-assistance";

type Market={id:string;name:string;district:string;village:string;market_translations?:{locale:string;name:string}[]};
type ShopOption={id:string;listingId:string;name:string;price:number;unit:string;available:boolean;stock:number;marketId:string};
type Product={id:string;categoryId:string;name:string;en:string;bho?:string;unit:string;category:string;categoryEn?:string;categoryBho?:string;searchTerms:string[];shops:ShopOption[]};
type CartLine={product:Product;shop:ShopOption;quantity:number};
const emojiFor=(name:string)=>/आलू|potato/i.test(name)?"🥔":/प्याज|onion/i.test(name)?"🧅":/टमाटर|tomato/i.test(name)?"🍅":/चावल|rice/i.test(name)?"🍚":/दूध|milk/i.test(name)?"🥛":/केला|banana/i.test(name)?"🍌":/आटा|flour/i.test(name)?"🌾":"🛒";

type Category={id:string;icon:string;names:Record<string,string>};\ntype MedicalShop={id:string;name:string;phone:string|null;address:string|null;village:string;marketId:string;doctorVisit:boolean};\nexport default function MarketplaceClient({markets,products,categories,medicalShops}:{markets:Market[];products:Product[];categories:Category[];medicalShops:MedicalShop[]}) {
 const router=useRouter();
 const hydrated=useRef(false);
 const [marketId,setMarketId]=useState(markets[0]?.id??"");
 const [search,setSearch]=useState("");
 const [category,setCategory]=useState("all");
 const [selectedShop,setSelectedShop]=useState("");
 const [announcement,setAnnouncement]=useState(0);
 const [selected,setSelected]=useState<Product|null>(null);
 const [cart,setCart]=useState<CartLine[]>([]);
 const [cartOpen,setCartOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [checkoutDone,setCheckoutDone]=useState("");
 const [marketMenu,setMarketMenu]=useState(false);
 const [locale,setLocale]=useState<"hi"|"en"|"bho">("hi");
 const [languageOpen,setLanguageOpen]=useState(false);
 useEffect(()=>{const saved=window.localStorage.getItem("haat-bazaar-locale");if(saved==="hi"||saved==="en"||saved==="bho")requestAnimationFrame(()=>setLocale(saved));},[]);
 useEffect(()=>{window.localStorage.setItem("haat-bazaar-locale",locale);},[locale]);
 const languageName=locale==="hi"?"हिन्दी":locale==="bho"?"भोजपुरी":"English";
 const text=(hi:string,en:string,bho:string)=>locale==="hi"?hi:locale==="bho"?bho:en;
 const categoryName=(cat:Category)=>cat.names[locale]??cat.names.hi??cat.names.en??"Other";
 useEffect(()=>{let savedCart:CartLine[]=[];try{const saved=window.localStorage.getItem("haat-bazaar-cart");if(saved)savedCart=JSON.parse(saved) as CartLine[];}catch{}requestAnimationFrame(()=>{if(savedCart.length){setCart(savedCart);if(savedCart[0]?.shop.marketId)setMarketId(savedCart[0].shop.marketId);}hydrated.current=true;});},[]);
 useEffect(()=>{if(hydrated.current){try{window.localStorage.setItem("haat-bazaar-cart",JSON.stringify(cart));}catch{}}},[cart]);
 const market=markets.find(m=>m.id===marketId);
 const marketLabel=(m:Market)=>m.market_translations?.find(t=>t.locale===locale)?.name??(locale==="hi"?(m.name==="Rampur Bazaar"?"रामपुर":m.name):m.name);
 const visibleProducts=useMemo(()=>products.map(p=>({...p,shops:p.shops.filter(s=>s.marketId===marketId&&s.available&&s.stock>0&&(!selectedShop||s.id===selectedShop))})).filter(p=>p.shops.length>0&&(category==="all"||p.categoryId===category)&&(!selectedShop||p.shops.some(s=>s.id===selectedShop))&&[p.name,p.en,...p.searchTerms,...p.shops.map(s=>s.name)].join(" ").toLowerCase().includes(search.toLowerCase())),[products,search,marketId,category,selectedShop]);
 const shopOptions=useMemo(()=>{const seen=new Map<string,{id:string;name:string;count:number}>();for(const product of products){for(const shop of product.shops.filter(s=>s.marketId===marketId&&s.available&&s.stock>0)){const current=seen.get(shop.id);seen.set(shop.id,{id:shop.id,name:shop.name,count:(current?.count??0)+1});}}return Array.from(seen.values());},[products,marketId]);
 const subtotal=cart.reduce((sum,line)=>sum+line.shop.price*line.quantity,0);
 const count=cart.reduce((sum,line)=>sum+line.quantity,0);
 function add(product:Product,shop:ShopOption){setCart(current=>{const found=current.find(x=>x.shop.listingId===shop.listingId);return found?current.map(x=>x.shop.listingId===shop.listingId?{...x,quantity:Math.min(shop.stock,x.quantity+1)}:x):[...current,{product,shop,quantity:1}];});setSelected(null);}
 function changeQty(index:number,delta:number){setCart(current=>current.map((x,i)=>i===index?{...x,quantity:Math.min(x.shop.stock,Math.max(0,x.quantity+delta))}:x).filter(x=>x.quantity>0));}
 async function placeOrder(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");
  try{
   const supabase=createClient();const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError)throw authError;if(!user){router.push("/login?next=%2F");return;}
   if(!marketId)throw new Error("पहले अपना बाज़ार चुनें।");
   const form=new FormData(event.currentTarget);
   const {data:address,error:addressError}=await supabase.from("customer_addresses").insert({
    customer_id:user.id,label:"Home",recipient_name:String(form.get("recipient_name")??"").trim(),phone:String(form.get("phone")??"").trim(),
    district:String(form.get("district")??"").trim(),village:String(form.get("village")??"").trim(),market_id:marketId,
    address_line:String(form.get("address_line")??"").trim(),landmark:String(form.get("landmark")??"").trim()||null
   }).select("id").single();
   if(addressError)throw addressError;
   const {data:checkoutId,error:checkoutError}=await supabase.rpc("create_customer_checkout",{
    p_market_id:marketId,p_address_id:address.id,p_items:cart.map(line=>({listing_id:line.shop.listingId,quantity:line.quantity,expected_price:line.shop.price})),p_customer_note:undefined,p_locale:"hi"
   });
   if(checkoutError)throw checkoutError;
   setCheckoutDone(checkoutId);setCart([]);
  }catch(err){setError(err instanceof Error?err.message:"ऑर्डर दर्ज नहीं हो सका।");}
  finally{setBusy(false);}
 }
 return <main className="min-h-screen">
  <header className="topbar"><div className="container nav-inner">
   <Link href="/" className="brand"><span className="brand-mark">ह</span><span>Haat <b>Bazaar</b><small>Apne Bazaar Se, Apne Ghar Tak</small></span></Link>
   <div className="market-wrap"><button className="market-pill" onClick={()=>setMarketMenu(!marketMenu)}><MapPin size={16}/><span><small>{text("आपका बाज़ार","Your market","रउरा बाजार")}</small><b>{market?(marketLabel(market)):text("बाज़ार चुनें","Choose a market","बाजार चुनीं")}</b></span><ChevronDown size={14}/></button>{marketMenu&&<div className="market-menu">{markets.map(m=><button key={m.id} onClick={()=>{setMarketId(m.id);setCart(current=>current.filter(line=>line.shop.marketId===m.id));setMarketMenu(false);}}>{marketLabel(m)} · {m.village}</button>)}</div>}</div>
   <div className="language-wrap"><button className="language-pill" onClick={()=>setLanguageOpen(open=>!open)} aria-label="Choose language" aria-expanded={languageOpen}><span>文</span><b>{languageName}</b><ChevronDown size={14}/></button>{languageOpen&&<div className="language-menu" role="dialog" aria-label="Choose language"><p>{text("भाषा चुनें","Choose language","भाषा चुनीं")}</p>{([{id:"hi",label:"हिन्दी",sub:"Hindi"},{id:"en",label:"English",sub:"अंग्रेज़ी"},{id:"bho",label:"भोजपुरी",sub:"Bhojpuri"}] as const).map(option=><button key={option.id} className={locale===option.id?"selected-language":""} onClick={()=>{setLocale(option.id);setLanguageOpen(false);}}><b>{option.label}</b><small>{option.sub}</small>{locale===option.id&&<span>✓</span>}</button>)}</div>}</div>
   <nav className="desktop-nav"><a href="#shops">{text("दुकानें","Shops","दुकान")}</a><a href="#products">{text("सामान","Products","सामान")}</a><Link href="/shop">{text("दुकानदार","Shopkeeper","दुकानदार")}</Link><Link href="/orders">{text("मेरे ऑर्डर","My orders","हमार ऑर्डर")}</Link><Link href="/login">{text("लॉगिन","Login","लॉगिन")}</Link></nav>
   <button className="login-button" onClick={()=>{setCartOpen(true);setCheckoutDone("");}}>{text("कार्ट","Cart","कार्ट")} ({count})</button>
  </div></header>
  <section className="hero container"><div className="hero-copy"><span className="eyebrow">{text("आपके अपने बाज़ार से","From your local market","रउरा आपन बाजार से")}</span><h1>{locale==="hi"?<>आपके गाँव का बाज़ार,<br/><em>अब आपके घर तक।</em></>:locale==="bho"?<>रउरा गाँव के बाजार,<br/><em>अब रउरा घरे तक।</em></>:<>Your local market,<br/><em>delivered to your home.</em></>}</h1><p>{text("अपने आसपास की दुकानों से रोज़मर्रा का सामान चुनें। कीमत की तुलना करें और अपनी पसंद की दुकान से मँगाएँ।","Shop everyday essentials from nearby stores. Compare prices and choose the shop you trust.","आपन आसपास के दुकान से रोज के सामान चुनीं। दाम के तुलना करीं आ अपना पसंद के दुकान से मँगाईं।")}</p>
   <div className="searchbar"><Search size={19}/><input aria-label="सामान खोजें" value={search} onChange={e=>setSearch(e.target.value)} placeholder={text("क्या मँगाना चाहते हैं? जैसे आलू, चावल...","Search products, e.g. rice, potato...","का मँगावे के बा? जइसे आलू, चाउर...")}/><button onClick={()=>document.getElementById("products")?.scrollIntoView({behavior:"smooth"})}>{text("खोजें","Search","खोजीं")}</button></div>
   <div className="hero-note"><span>✓ {text("अपने बाज़ार की दुकानें","Shops in your market","अपना बाजार के दुकान")}</span><span>✓ {text("एक ही जगह कीमतों की तुलना","Compare prices in one place","एके जगह दाम के तुलना")}</span></div></div>
   <div className="hero-art" aria-label="Local grocery market illustration"><div className="sun"/><div className="basket">🧺</div><div className="produce p1">🥬</div><div className="produce p2">🍅</div><div className="produce p3">🥕</div><div className="produce p4">🍌</div><div className="art-caption">ताज़ा सामान • अपने दुकानदार</div></div>
  </section>
  <MedicalAssistance shops={medicalShops.filter(shop=>shop.marketId===marketId)} locale={locale} marketName={market?marketLabel(market):text("बाज़ार चुनें","Choose a market","बाजार चुनीं")} />\n  <section className="container trust-strip"><div><b>{locale==="hi"?"स्थानीय दुकानें":"Local shops"}</b><small>{locale==="hi"?"अपने बाज़ार के दुकानदारों से खरीदें":"Buy from shops in your market"}</small></div><div><b>{text("खुली कीमतें","Clear prices","साफ दाम")}</b><small>{text("ऑर्डर से पहले कीमत देखें","See prices before ordering","ऑर्डर से पहिले दाम देखीं")}</small></div><div><b>{text("एक आसान checkout","Easy checkout","आसान checkout")}</b><small>{text("अलग-अलग दुकानों का सामान एक कार्ट में","Items from different shops in one cart","अलग-अलग दुकान के सामान एके कार्ट में")}</small></div><div><b>{text("₹25 डिलीवरी","₹25 delivery","₹25 डिलीवरी")}</b><small>{text("प्रति ग्राहक checkout केवल एक बार","Charged once per customer checkout","हर ग्राहक checkout पर एके बेर")}</small></div></section>
  <section className="container market-banner"><div><span className="eyebrow">{text("आपका स्थानीय बाज़ार","Your local market","रउरा स्थानीय बाजार")}</span><h2>{market?(marketLabel(market)):text("अपना बाज़ार चुनें","Choose your market","अपना बाजार चुनीं")}</h2><p>{market?market.village+", "+market.district:"बाज़ार चुनने के बाद उपलब्ध दुकानें और सामान दिखेंगे"}</p></div><Link href="/shop" className="merchant-cta">{text("दुकानदार हैं? अपनी दुकान जोड़ें","Are you a shopkeeper? Add your shop","दुकानदार बानी? आपन दुकान जोड़ीं")}</Link></section>
  <section className="container promo-section"><div className="promo-heading"><div><span className="eyebrow">HAAT BAZAAR · {text("खास बातें","Highlights","खास बात")}</span><h2>आपके बाज़ार की खास बातें</h2></div><div className="promo-controls"><button aria-label="पिछली जानकारी" onClick={()=>setAnnouncement((announcement+2)%3)}>‹</button><span>{announcement+1} / 3</span><button aria-label="अगली जानकारी" onClick={()=>setAnnouncement((announcement+1)%3)}>›</button></div></div><article className="promo-card"><span>{["🛍️","🏪","🚚"][announcement]}</span><div><b>{["एक जगह कई दुकानें","अपने दुकानदारों को चुनें","घर तक COD सुविधा"][announcement]}</b><p>{["एक ही सामान की उपलब्धता और कीमत अलग-अलग दुकानों में देखें।","अपने इलाके की दुकानें खोजें और पसंद की दुकान से सामान चुनें।","ऑर्डर की पुष्टि करें और डिलीवरी के समय नकद भुगतान करें।"][announcement]}</p></div></article></section>
  <section id="shops" className="container section shop-directory"><div className="section-heading"><div><span className="eyebrow">{text("अपने आसपास","Nearby","आसपास")}</span><h2>{text("लोकल दुकानें","Local shops","आसपास के दुकान")}</h2><p className="muted">{text("दुकान चुनें और उसके उपलब्ध सामान देखें","Choose a shop and browse its products","दुकान चुनीं आ ओकर सामान देखीं")}</p></div><span className="muted">{shopOptions.length} {text("दुकानें","shops","दुकान")}</span></div><div className="shop-card-grid">{shopOptions.map(shop=><button key={shop.id} className={"directory-shop-card "+(selectedShop===shop.id?"directory-shop-active":"")} onClick={()=>{setSelectedShop(selectedShop===shop.id?"":shop.id);document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}><span className="shop-card-icon">🏪</span><b>{shop.name}</b><small>{shop.count} सामान उपलब्ध</small><span className="shop-card-action">{selectedShop===shop.id?"चयन हटाएँ":"सामान देखें →"}</span></button>)}</div>{shopOptions.length===0&&<p className="empty-state">इस बाज़ार में दुकानें जुड़ने के बाद यहाँ दिखाई देंगी।</p>}</section>
  <section id="products" className="container section"><div className="section-heading"><div><span className="eyebrow">{text("अपने बाज़ार में उपलब्ध","Available in your market","रउरा बाजार में उपलब्ध")}</span><h2>{selectedShop?shopOptions.find(s=>s.id===selectedShop)?.name+text(" के सामान"," products"," के सामान"):text("लोकप्रिय सामान","Popular products","लोकप्रिय सामान")}</h2><p className="muted">{market?market.village+", "+market.district:"अपना बाज़ार चुनें"} · एक सामान, कई दुकानें</p></div><span className="muted">{visibleProducts.length} {text("सामान","products","सामान")} {selectedShop&&<button className="clear-shop-filter" onClick={()=>setSelectedShop("")}>दुकान फ़िल्टर हटाएँ</button>}</span></div>
   {!markets.length&&<p className="empty-state">अभी कोई बाज़ार सक्रिय नहीं है। Admin पहले बाज़ार जोड़ेगा।</p>}
   <div className="category-grid">{[{id:"all",icon:"🧺",names:{hi:"सभी",en:"All",bho:"सब"}},...categories].map(cat=><button key={cat.id} className={"category-card "+(category===cat.id?"category-active":"")} onClick={()=>setCategory(cat.id)}><span>{cat.icon}</span><b>{cat.id==="all"?text("सभी","All","सब"):categoryName(cat)}</b></button>)}</div><div className="product-grid">{visibleProducts.map(p=><article className="product-card" key={p.id}><div className="product-visual"><span>{emojiFor(p.name)}</span><small>{p.shops.length} {text("दुकानें","shops","दुकान")}</small></div><div className="product-info"><h3>{locale==="en"?(p.en||p.name):locale==="bho"?(p.bho||p.name):p.name}</h3><p>{locale==="en"?p.name+" · "+p.unit:locale==="bho"?(p.en||p.name)+" · "+p.unit:(p.en||p.name)+" · "+p.unit}</p><div className="price-row"><strong>₹{Math.min(...p.shops.map(s=>s.price))}<small> से शुरू</small></strong><button onClick={()=>setSelected(p)}>{text("दुकानें देखें","View shops","दुकान देखीं")}</button></div></div></article>)}</div>
   {markets.length>0&&visibleProducts.length===0&&<p className="empty-state">इस बाज़ार में अभी सामान सूचीबद्ध नहीं है। कृपया बाद में देखें।</p>}
  </section>
  <section className="container service-strip"><div className="service-orders"><ShoppingBasket/><span><b>अपने ऑर्डर देखें</b><small>ऑर्डर की स्थिति और अपडेट देखें</small></span><Link href="/orders">ऑर्डर देखें →</Link></div><div><ShoppingBasket/><span><b>एक आसान ऑर्डर</b><small>कई दुकानों से सामान चुनें</small></span></div><div><Store/><span><b>अपने स्थानीय दुकानदार</b><small>अपने बाज़ार की दुकानें</small></span></div><div><Truck/><span><b>घर तक डिलीवरी</b><small>शुरुआत में COD सुविधा</small></span></div></section>
  <footer className="footer"><div className="container footer-inner"><b>Haat Bazaar</b><span>Apne Bazaar Se, Apne Ghar Tak.</span><span>स्थानीय बाज़ार को डिजिटल बनाने की पहल।</span><Link href="/delivery">डिलीवरी पार्टनर</Link></div></footer>
  {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><section className="choice-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">दुकान और कीमत चुनें</span><h2>{emojiFor(selected.name)} {selected.name} <small>({selected.en})</small></h2></div><button className="icon-button" onClick={()=>setSelected(null)} aria-label="Close"><X/></button></div><p className="muted">आप इस सामान को किस दुकान से लेना चाहेंगे?</p>{selected.shops.map(s=><div className="shop-choice" key={s.id}><div><b>{s.name}</b><small>उपलब्ध · {s.stock} {s.unit}</small></div><strong>₹{s.price}/{s.unit}</strong><button disabled={!s.available||s.stock<=0} onClick={()=>add(selected,s)}>कार्ट में डालें</button></div>)}</section></div>}
  {cartOpen&&<div className="modal-backdrop" onClick={()=>setCartOpen(false)}><section className="cart-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">आपका ऑर्डर</span><h2>मेरा कार्ट</h2></div><button className="icon-button" onClick={()=>setCartOpen(false)} aria-label="Close"><X/></button></div>
   {checkoutDone?<div className="success-message"><b>ऑर्डर दर्ज हुआ!</b><p>आपका ऑर्डर सफलतापूर्वक दर्ज हो गया है। भुगतान डिलीवरी पर नकद होगा।</p><small>Checkout ID: {checkoutDone}</small><p><Link href="/orders" className="text-button">मेरे ऑर्डर देखें</Link></p></div>:cart.length===0?<p className="muted">आपका कार्ट अभी खाली है। सामान चुनने के लिए दुकानें देखें।</p>:<>
    {cart.map((line,i)=><div className="cart-line" key={line.shop.listingId}><div><b>{line.product.name} · {line.shop.name}</b><small>₹{line.shop.price}/{line.shop.unit}</small></div><div className="quantity"><button onClick={()=>changeQty(i,-1)}><Minus size={13}/></button><b>{line.quantity}</b><button onClick={()=>changeQty(i,1)}><Plus size={13}/></button></div><strong>₹{(line.shop.price*line.quantity).toFixed(2)}</strong></div>)}
    <div className="cart-total"><span>सामान का कुल</span><b>₹{subtotal.toFixed(2)}</b></div><div className="cart-total"><span>डिलीवरी (एक बार प्रति checkout)</span><b>₹25</b></div><div className="cart-total grand"><span>कुल (COD)</span><b>₹{(subtotal+25).toFixed(2)}</b></div>
    <form onSubmit={placeOrder} className="mt-4 grid gap-2"><h3 className="font-semibold text-[#174c38]">डिलीवरी का पता</h3><label className="text-xs">प्राप्तकर्ता का नाम<input name="recipient_name" required minLength={2} className="mt-1 w-full rounded-lg border p-2.5"/></label><label className="text-xs">मोबाइल नंबर<input name="phone" type="tel" required minLength={10} className="mt-1 w-full rounded-lg border p-2.5"/></label><div className="grid grid-cols-2 gap-2"><label className="text-xs">ज़िला<input name="district" required className="mt-1 w-full rounded-lg border p-2.5"/></label><label className="text-xs">गाँव<input name="village" required className="mt-1 w-full rounded-lg border p-2.5"/></label></div><label className="text-xs">पूरा पता<input name="address_line" required minLength={5} className="mt-1 w-full rounded-lg border p-2.5"/></label><label className="text-xs">नज़दीकी पहचान (वैकल्पिक)<input name="landmark" className="mt-1 w-full rounded-lg border p-2.5"/></label><button className="checkout-button" disabled={busy}>{busy?"ऑर्डर दर्ज हो रहा है…":"पुष्टि करें और COD ऑर्डर करें"}</button></form>
    <p className="muted">ईमेल OTP लॉगिन के बाद ही ऑर्डर दर्ज होगा।</p>
   </>}
   {error&&<p className="error-message">{error}</p>}<button className="text-button" onClick={()=>setCartOpen(false)}>बाज़ार में वापस जाएँ</button>
  </section></div>}
 </main>;
}
