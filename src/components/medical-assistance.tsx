"use client";
import { useState } from "react";
import { Phone, MessageCircle, Stethoscope, X } from "lucide-react";

type MedicalShop={id:string;name:string;phone:string|null;address:string|null;village:string;doctorVisit:boolean};
type Locale="hi"|"en"|"bho";
const copy={
 hi:{button:"मेडिकल सहायता",tag:"दवा और डॉक्टर सहायता",title:"आपके बाज़ार की मेडिकल दुकानें",sub:"दवा मँगाएँ या डॉक्टर के घर आने के बारे में सीधे दुकान से बात करें।",none:"इस बाज़ार में अभी मेडिकल दुकान सूचीबद्ध नहीं है। जल्द ही उपलब्ध होगी।",call:"कॉल करें",visit:"डॉक्टर विज़िट पूछें",close:"बंद करें",safe:"दवा केवल लाइसेंस प्राप्त मेडिकल स्टोर से लें। आपात स्थिति में नज़दीकी अस्पताल/112 से संपर्क करें।"},
 en:{button:"Medical help",tag:"Medicine & doctor support",title:"Medical shops in your market",sub:"Order medicines or contact a shop to ask about a doctor home visit.",none:"No medical shop is listed in this market yet. Check again soon.",call:"Call shop",visit:"Ask for doctor visit",close:"Close",safe:"Order medicines only from licensed pharmacies. For emergencies, contact the nearest hospital or 112."},
 bho:{button:"मेडिकल मदद",tag:"दवाई आ डॉक्टर के मदद",title:"रउरा बाजार के मेडिकल दुकान",sub:"दवाई मँगाईं या डॉक्टर के घरे आवे के बारे में दुकान से बात करीं।",none:"एह बाजार में अभी मेडिकल दुकान दर्ज नइखे। जल्दी उपलब्ध होई।",call:"फोन करीं",visit:"डॉक्टर आवे के पूछीं",close:"बंद करीं",safe:"दवाई लाइसेंसधारी मेडिकल दुकान से ही लीं। इमरजेंसी में नजदीकी अस्पताल या 112 पर संपर्क करीं।"}
};
export default function MedicalAssistance({shops,locale,marketName}:{shops:MedicalShop[];locale:Locale;marketName:string}) {
 const [open,setOpen]=useState(false);const t=copy[locale];
 return <section className="medical-feature container">
  <button className="medical-feature-trigger" onClick={()=>setOpen(true)}><span className="medical-feature-icon"><Stethoscope size={30}/></span><span className="medical-feature-copy"><small>{t.tag}</small><b>{t.button}</b><em>{t.sub}</em></span><span className="medical-feature-arrow">→</span></button>
  {open&&<div className="medical-overlay" role="dialog" aria-modal="true" aria-label={t.title}><div className="medical-dialog"><button className="medical-close" onClick={()=>setOpen(false)} aria-label={t.close}><X/></button><span className="medical-kicker">✚ {t.tag}</span><h2>{t.title}</h2><p>{marketName}</p><div className="medical-shop-list">{shops.length===0?<p className="medical-empty">{t.none}</p>:shops.map(shop=><article key={shop.id} className="medical-shop-card"><div><b>🏥 {shop.name}</b><small>{shop.address||shop.village}</small>{shop.doctorVisit&&<span className="doctor-available">✓ Doctor visit enquiries</span>}</div><div className="medical-actions">{shop.phone&&<a href={`tel:${shop.phone}`}><Phone size={15}/>{t.call}</a>}{shop.phone&&shop.doctorVisit&&<a className="whatsapp-action" href={`https://wa.me/${shop.phone.replace(/\\D/g,"")}?text=${encodeURIComponent(t.visit+" - "+marketName)}`} target="_blank" rel="noreferrer"><MessageCircle size={15}/>{t.visit}</a>}</div></article>)}</div><p className="medical-safety">{t.safe}</p><button className="medical-dismiss" onClick={()=>setOpen(false)}>{t.close}</button></div></div>}
 </section>;
}
