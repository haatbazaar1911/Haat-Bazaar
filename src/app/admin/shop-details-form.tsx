"use client";

import {useActionState} from "react";
import {adminAddShopListing,adminCreateShopProduct,updateAdminShop} from "./actions";
import type {ShopUpdateState} from "./actions";

type Product={
 id:string;default_unit:string;brand_name:string|null;variant_name:string|null;pack_size:string|null;parent_product_id:string|null;
 product_translations:{name:string;locale:string}[];
};
type Category={id:string;category_translations:{name:string;locale:string}[]};
type Shop={
 id:string;name:string;owner_name:string|null;owner_email:string|null;phone:string|null;address:string|null;
 description:string|null;status:string;is_medical_shop:boolean;doctor_visit_available:boolean;
};
const initialState:ShopUpdateState={status:"idle",message:""};

export default function ShopDetailsForm({shop,products,categories}:{shop:Shop;products:Product[];categories:Category[]}){
 const [state,formAction,pending]=useActionState(updateAdminShop,initialState);
 return <>
  <details className="mt-3">
   <summary className="cursor-pointer text-xs font-semibold text-[#174c38]">दुकान की जानकारी और मालिक का ईमेल संपादित करें</summary>
   <form action={formAction} className="mt-2 grid gap-2 sm:grid-cols-2">
    <input type="hidden" name="shopId" value={shop.id}/>
    <input name="name" required minLength={2} defaultValue={shop.name} placeholder="Shop name" className="rounded border p-2 text-xs"/>
    <input name="ownerName" required minLength={2} defaultValue={shop.owner_name??""} placeholder="Owner" className="rounded border p-2 text-xs"/>
    <input name="ownerEmail" type="email" required defaultValue={shop.owner_email??""} placeholder="Owner login email (OTP)" className="rounded border p-2 text-xs sm:col-span-2"/>
    <input name="phone" required defaultValue={shop.phone??""} placeholder="Phone" className="rounded border p-2 text-xs"/>
    <input name="address" required defaultValue={shop.address??""} placeholder="Address" className="rounded border p-2 text-xs"/>
    <textarea name="description" defaultValue={shop.description??""} placeholder="Description" className="rounded border p-2 text-xs sm:col-span-2"/>
    <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="isMedicalShop" value="true" defaultChecked={shop.is_medical_shop}/> मेडिकल / Pharmacy</label>
    <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="doctorVisitAvailable" value="true" defaultChecked={shop.doctor_visit_available}/> Doctor visit enquiries</label>
    <button disabled={pending} className="rounded bg-[#174c38] p-2 text-xs font-semibold text-white disabled:opacity-60 sm:col-span-2">{pending?"सेव हो रहा है…":"जानकारी अपडेट करें"}</button>
    {state.status!=="idle"&&<p role="status" aria-live="polite" className={`flex items-center gap-2 rounded-lg p-2 text-xs font-semibold sm:col-span-2 ${state.status==="success"?"bg-emerald-50 text-emerald-800":"bg-red-50 text-red-700"}`}>
      {state.status==="success"?"✓":"!"} {state.message}
    </p>}
   </form>
  </details>
  <details className="mt-3">
   <summary className="cursor-pointer text-xs font-semibold text-[#174c38]">इस दुकान में catalogue product जोड़ें</summary>
   <form action={adminAddShopListing} className="mt-2 grid gap-2 sm:grid-cols-[1fr_110px_90px_auto]">
    <input type="hidden" name="shopId" value={shop.id}/>
    <select name="productId" required defaultValue="" className="min-w-0 rounded border bg-white p-2 text-xs">
     <option value="" disabled>Catalogue product चुनें</option>
     {products.map(product=><option key={product.id} value={product.id}>{product.product_translations.find(t=>t.locale==="hi")?.name??product.product_translations.find(t=>t.locale==="en")?.name??product.product_translations[0]?.name??"Product"} {[product.brand_name,product.variant_name,product.pack_size].filter(Boolean).join(" · ")}</option>)}
    </select>
    <input name="price" type="number" min="0" step="0.01" required placeholder="₹ Price" className="rounded border p-2 text-xs"/>
    <input name="unit" defaultValue="kg" required placeholder="Unit (kg, piece, litre)" className="rounded border p-2 text-xs"/>
    <label className="grid gap-1 text-xs sm:col-span-2">Product photo (JPG / PNG / WebP, maximum 1 MB)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="rounded border p-2 text-xs"/></label>
    <button className="rounded border border-[#174c38] px-3 py-2 text-xs font-semibold text-[#174c38]">दुकान में जोड़ें</button>
   </form>
   <p className="mt-1 text-[11px] text-stone-500">Product इस दुकान की active listing के रूप में जुड़ जाएगा। फोटो अपलोड करने पर ग्राहक को वही फोटो दिखाई देगी। फोटो optional है और 1 MB से बड़ी नहीं हो सकती।</p>
  </details>
  <details className="mt-3">
   <summary className="cursor-pointer text-xs font-semibold text-[#174c38]">नया product सीधे इस दुकान में जोड़ें (Master catalogue चुनना ज़रूरी नहीं)</summary>
   <form action={adminCreateShopProduct} encType="multipart/form-data" className="mt-3 grid gap-2 sm:grid-cols-2">
    <input type="hidden" name="shopId" value={shop.id}/>
    <label className="grid gap-1 text-xs sm:col-span-2">Product name · English<input name="name_en" required minLength={2} placeholder="e.g. Fresh Tomato" className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">हिन्दी नाम<input name="name_hi" required placeholder="जैसे ताज़ा टमाटर" className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">भोजपुरी नाम<input name="name_bho" required placeholder="जइसे ताजा टमाटर" className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">Category<select name="categoryId" defaultValue="" className="rounded border bg-white p-2 text-sm"><option value="">No category</option>{categories.map(category=><option key={category.id} value={category.id}>{category.category_translations.find(t=>t.locale==="hi")?.name??category.category_translations[0]?.name??category.id}</option>)}</select></label>
    <label className="grid gap-1 text-xs">Unit<input name="unit" defaultValue="kg" required maxLength={32} className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">Shop price (₹)<input name="price" type="number" min="0" step="0.01" required className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">Stock quantity<input name="stockQuantity" type="number" min="0" step="0.001" defaultValue="999999" required className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">Brand (optional)<input name="brandName" maxLength={100} className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">Variant / type<input name="variantName" maxLength={120} className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">Pack size<input name="packSize" maxLength={40} placeholder="e.g. 1 kg / 500 ml" className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">Parent product (optional)<select name="parentProductId" defaultValue="" className="rounded border bg-white p-2 text-sm"><option value="">Main product</option>{products.filter(product=>!product.parent_product_id).map(product=><option key={product.id} value={product.id}>{product.product_translations.find(t=>t.locale==="en")?.name??product.product_translations[0]?.name??"Product"}</option>)}</select></label>
    <label className="grid gap-1 text-xs sm:col-span-2">Description (English)<textarea name="description_en" rows={2} className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">विवरण हिन्दी<textarea name="description_hi" rows={2} className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs">विवरण भोजपुरी<textarea name="description_bho" rows={2} className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs sm:col-span-2">Product image (JPG / PNG / WebP, max 1 MB)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="rounded border p-2 text-sm"/></label>
    <label className="grid gap-1 text-xs sm:col-span-2">Listing status<select name="available" defaultValue="true" className="rounded border bg-white p-2 text-sm"><option value="true">Available</option><option value="false">Out of stock / hidden</option></select></label>
    <button className="rounded bg-[#174c38] px-4 py-2 text-sm font-semibold text-white sm:col-span-2">Product बनाएं और इस दुकान में जोड़ें</button>
   </form>
   <p className="mt-1 text-[11px] text-stone-500">यह product Master catalogue में भी सुरक्षित होगा, तीनों भाषाओं के नाम के साथ। Photo optional है और 1 MB की सीमा लागू है।</p>
  </details>
 </>;
}
