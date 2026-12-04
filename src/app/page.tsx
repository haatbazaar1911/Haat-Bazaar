/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from "@/lib/supabase/server";
import MarketplaceClient from "./marketplace-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: markets }, { data: rows, error }, { data: categories }, { data: medicalRows, error: medicalError }, { data: savedAddresses }, { data: profile }, { data: shopMemberships }] = await Promise.all([
    supabase.from("markets").select("id,name,district,village,market_translations(locale,name)").eq("is_active", true).order("district"),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any).from("catalogue_products").select(
      "id,image_path,default_unit,category_id,brand_name,variant_name,pack_size,parent_product_id,categories!catalogue_products_category_id_fkey(parent_id,category_translations(name,locale)),product_translations(name,locale,search_aliases),shop_listings(id,price,unit,stock_quantity,is_available,status,image_path,shops(id,name,market_id,status,is_open,image_path))",
    ).eq("is_active", true).order("created_at", { ascending: false }).limit(250)
      .eq("shop_listings.status", "active").eq("shop_listings.is_available", true)
      .eq("shop_listings.shops.status", "approved").eq("shop_listings.shops.is_open", true),
    supabase.from("categories").select("id,icon,parent_id,category_translations(locale,name)").eq("is_active",true).order("sort_order"),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any).from("shops").select("id,name,phone,address,market_id,doctor_visit_available,image_path").eq("is_medical_shop",true).eq("status","approved").eq("is_open",true).order("name"),
    user ? (supabase as any).from("customer_addresses").select("id,label,recipient_name,phone,district,village,market_id,address_line,landmark,is_default").eq("customer_id",user.id).order("is_default",{ascending:false}).order("created_at",{ascending:false}) : Promise.resolve({data:[]}),
    user ? (supabase as any).from("profiles").select("referral_code,role").eq("id",user.id).maybeSingle() : Promise.resolve({data:null}),
    user ? (supabase as any).from("shop_members").select("shop_id").eq("user_id", user.id).limit(1) : Promise.resolve({data:[]}),
  ]);

  const mapped = (rows ?? []).map((product:any) => {
    const translations = product.product_translations ?? [];
    const hindi = translations.find((translation:any) => translation.locale === "hi");
    const english = translations.find((translation:any) => translation.locale === "en");
    const bhojpuri = translations.find((translation:any) => translation.locale === "bho");
    const categoryTranslations = product.categories?.category_translations ?? [];
    const hindiCategory = categoryTranslations.find((translation:any) => translation.locale === "hi");
    const englishCategory = categoryTranslations.find((translation:any) => translation.locale === "en");
    const bhojpuriCategory = categoryTranslations.find((translation:any) => translation.locale === "bho");
    const listings = (product.shop_listings ?? []).filter((listing:any) =>
      listing.status === "active" &&
      listing.is_available &&
      listing.shops?.status === "approved" &&
      listing.shops.is_open
    );

    return {
      id: product.id,
      categoryId: product.categories?.parent_id ?? product.category_id ?? "",
      name: hindi?.name ?? english?.name ?? "सामान",
      en: english?.name ?? "",
      bho: bhojpuri?.name ?? hindi?.name ?? english?.name ?? "",
      unit: product.default_unit,
      brandName: product.brand_name ?? "",
      variantName: product.variant_name ?? "",
      packSize: product.pack_size ?? "",
      parentProductId: product.parent_product_id ?? null,
      searchTerms: translations.flatMap((translation:any) => [translation.name, ...(translation.search_aliases??[])]),
      category: hindiCategory?.name ?? categoryTranslations[0]?.name ?? "अन्य",
      categoryEn: englishCategory?.name ?? "Other",
      categoryBho: bhojpuriCategory?.name ?? hindiCategory?.name ?? "अन्य",
      shops: listings.map((listing:any) => ({
        id: listing.shops!.id,
        imageUrl: listing.shops!.image_path ? supabase.storage.from("marketplace-images").getPublicUrl(listing.shops!.image_path).data.publicUrl : null,
        productImageUrl: (listing.image_path??product.image_path) ? supabase.storage.from("marketplace-images").getPublicUrl(listing.image_path??product.image_path).data.publicUrl : null,
        listingId: listing.id,
        name: listing.shops!.name,
        price: Number(listing.price),
        unit: listing.unit,
        available: listing.is_available,
        marketId: listing.shops!.market_id,
      })),
    };
  }).filter((product:any) => product.shops.length > 0 || (rows??[]).some((candidate:any) => candidate.parent_product_id === product.id && (candidate.shop_listings??[]).some((listing:any) => listing.status === "active" && listing.is_available && listing.shops?.status === "approved" && listing.shops.is_open)));

  if (error) {
    console.error("Marketplace catalogue query failed:", error.message);
  }

  if (medicalError) console.error("Medical directory query failed:", medicalError.message);
  const allActiveCategories=categories??[];
  const englishCategoryName=(category:any)=>String((category.category_translations??[]).find((t:any)=>t.locale==="en")?.name??"").toLocaleLowerCase();
  const mappedCategories=allActiveCategories.filter((category:any)=>!category.parent_id).map((category:any)=>({
    id:category.id,
    icon:category.icon??"🛒",
    names:Object.fromEntries((category.category_translations??[]).map((t:any)=>[t.locale,t.name])) as Record<string,string>,
    childIds:allActiveCategories.filter((candidate:any)=>{
      if(candidate.parent_id===category.id)return true;
      const rootName=englishCategoryName(category);
      const childName=englishCategoryName(candidate);
      if(rootName==="vegetables")return /vegetable|leafy greens|potato\s*&\s*onion|tomato\s*&\s*chilli/.test(childName);
      if(rootName==="fruits")return /fruit/.test(childName);
      return false;
    }).map((candidate:any)=>candidate.id),
  }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const medicalShops=(medicalRows??[]).map((shop:any)=>({id:shop.id,name:shop.name,phone:shop.phone,address:shop.address,village:shop.address??"",marketId:shop.market_id,doctorVisit:shop.doctor_visit_available,imageUrl:shop.image_path?supabase.storage.from("marketplace-images").getPublicUrl(shop.image_path).data.publicUrl:null}));
  return <MarketplaceClient customerId={user?.id ?? null} markets={markets ?? []} products={mapped} categories={mappedCategories} medicalShops={medicalShops} savedAddresses={savedAddresses ?? []} userEmail={user?.email ?? null} userName={String(user?.user_metadata?.full_name ?? "")} referralCode={profile?.referral_code ?? ""} isShopPartner={Boolean(shopMemberships?.length || profile?.role === "shopkeeper") } />;
}
