import { createClient } from "@/lib/supabase/server";
import MarketplaceClient from "./marketplace-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();
  const [{ data: markets }, { data: rows, error }] = await Promise.all([
    supabase.from("markets").select("id,name,district,village,market_translations(locale,name)").eq("is_active", true).order("district"),
    supabase.from("catalogue_products").select(
      "id,default_unit,category_id,categories!catalogue_products_category_id_fkey(category_translations(name,locale)),product_translations(name,locale,search_aliases),shop_listings(id,price,unit,stock_quantity,is_available,status,shops(id,name,market_id,status,is_open))",
    ).eq("is_active", true).order("created_at", { ascending: false }).limit(250),
  ]);

  const mapped = (rows ?? []).map((product) => {
    const translations = product.product_translations ?? [];
    const hindi = translations.find((translation) => translation.locale === "hi");
    const english = translations.find((translation) => translation.locale === "en");\n    const bhojpuri = translations.find((translation) => translation.locale === "bho");
    const categoryTranslations = product.categories?.category_translations ?? [];
    const hindiCategory = categoryTranslations.find((translation) => translation.locale === "hi");\n    const englishCategory = categoryTranslations.find((translation) => translation.locale === "en");\n    const bhojpuriCategory = categoryTranslations.find((translation) => translation.locale === "bho");
    const listings = (product.shop_listings ?? []).filter((listing) =>
      listing.status === "active" &&
      listing.is_available &&
      listing.stock_quantity > 0 &&
      listing.shops?.status === "approved" &&
      listing.shops.is_open
    );

    return {
      id: product.id,
      name: hindi?.name ?? english?.name ?? "सामान",
      en: english?.name ?? "",\n      bho: bhojpuri?.name ?? hindi?.name ?? english?.name ?? "",
      unit: product.default_unit,
      searchTerms: translations.flatMap((translation) => [translation.name, ...translation.search_aliases]),
      category: hindiCategory?.name ?? categoryTranslations[0]?.name ?? "अन्य",\n      categoryEn: englishCategory?.name ?? "Other",\n      categoryBho: bhojpuriCategory?.name ?? hindiCategory?.name ?? "अन्य",
      shops: listings.map((listing) => ({
        id: listing.shops!.id,
        listingId: listing.id,
        name: listing.shops!.name,
        price: Number(listing.price),
        unit: listing.unit,
        available: listing.is_available,
        stock: Number(listing.stock_quantity),
        marketId: listing.shops!.market_id,
      })),
    };
  }).filter((product) => product.shops.length > 0);

  if (error) {
    console.error("Marketplace catalogue query failed:", error.message);
  }

  return <MarketplaceClient markets={markets ?? []} products={mapped} />;
}
