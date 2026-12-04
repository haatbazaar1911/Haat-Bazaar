"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
function value(data:FormData,key:string){return String(data.get(key)??"").trim();}
async function adminClient(){const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");if(user.app_metadata?.role!=="admin")redirect("/");return supabase;}
export async function reviewShop(formData:FormData){const s=await adminClient();const id=value(formData,"shopId"),decision=value(formData,"decision");if(!id||!["approved","rejected","suspended","pending"].includes(decision))throw new Error("Invalid shop review.");const {error}=await s.rpc("admin_review_shop",{target_shop:id,decision:decision as "approved"|"rejected"|"suspended"|"pending",review_note:undefined});if(error)throw new Error(error.message);revalidatePath("/admin");}
export async function reviewProductSubmission(formData:FormData){const s=await adminClient();const id=value(formData,"submissionId"),decision=value(formData,"decision");if(!id||!["approved","rejected"].includes(decision))throw new Error("Invalid product review.");const {error}=await s.rpc("admin_review_product_submission",{target_submission:id,decision:decision as "approved"|"rejected",review_note:undefined});if(error)throw new Error(error.message);revalidatePath("/admin");}
export async function createMarket(formData:FormData){
 const s=await adminClient();
 const en=value(formData,"name_en"),hi=value(formData,"name_hi"),bho=value(formData,"name_bho"),district=value(formData,"district"),village=value(formData,"village");
 if(!en||!hi||!bho||!district||!village)throw new Error("Fill all market translations and location.");
 const slug=(village+"-"+district).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const {data,error}=await s.from("markets").insert({name:en,district,village,slug,is_active:false}).select("id").single();
 if(error)throw new Error(error.message);
 const {error:translationError}=await s.from("market_translations").insert([{market_id:data.id,locale:"en",name:en},{market_id:data.id,locale:"hi",name:hi},{market_id:data.id,locale:"bho",name:bho}]);
 if(translationError)throw new Error(translationError.message);
 revalidatePath("/admin");revalidatePath("/shop");
}
const PRODUCT_IMAGE_LIMIT=1024*1024;
type ProductImage={file:File;contentType:"image/jpeg"|"image/png"|"image/webp";extension:"jpg"|"png"|"webp"};
async function optionalProductImage(formData:FormData):Promise<ProductImage|null>{
 const file=formData.get("image");
 if(!(file instanceof File)||file.size===0)return null;
 if(file.size>PRODUCT_IMAGE_LIMIT)throw new Error("Image must be 1 MB or smaller. Please choose a smaller photo.");
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 let contentType:ProductImage["contentType"],extension:ProductImage["extension"];
 if(bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff){contentType="image/jpeg";extension="jpg";}
 else if(bytes.length>=8&&bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47&&bytes[4]===0x0d&&bytes[5]===0x0a&&bytes[6]===0x1a&&bytes[7]===0x0a){contentType="image/png";extension="png";}
 else if(bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP"){contentType="image/webp";extension="webp";}
 else throw new Error("Please choose a genuine JPG, PNG or WebP image (maximum 1 MB).");
 return {file,contentType,extension};
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function createTrilingualProduct(s:any,formData:FormData){
 const names={en:value(formData,"name_en"),hi:value(formData,"name_hi"),bho:value(formData,"name_bho")};
 const unit=value(formData,"unit")||"kg",image=await optionalProductImage(formData);
 if(names.en.length<2||!names.hi||!names.bho||!unit||unit.length>32)throw new Error("Enter the product name in English, Hindi and Bhojpuri, plus a valid unit.");
 const {data:productId,error}=await s.rpc("admin_create_catalogue_product_trilingual",{
  p_name_en:names.en,p_name_hi:names.hi,p_name_bho:names.bho,p_unit:unit,
  p_category_id:value(formData,"categoryId")||null,
  p_description_en:value(formData,"description_en")||null,
  p_description_hi:value(formData,"description_hi")||null,
  p_description_bho:value(formData,"description_bho")||null,
  p_brand_name:value(formData,"brandName")||null,
  p_variant_name:value(formData,"variantName")||null,
  p_pack_size:value(formData,"packSize")||null,
  p_parent_product_id:value(formData,"parentProductId")||null
 });
 if(error||!productId)throw new Error(error?.message??"Could not create catalogue product.");
 if(image){
  const path=`${productId}/catalogue/${Date.now()}.${PRODUCT_IMAGE_TYPES[image.type]}`;
  const {error:uploadError}=await s.storage.from("marketplace-images").upload(path,image,{contentType:image.type,upsert:false});
  if(uploadError)throw new Error(uploadError.message);
  const {error:imageError}=await s.rpc("admin_set_catalogue_product_image",{p_product_id:productId,p_image_path:path});
  if(imageError){await s.storage.from("marketplace-images").remove([path]);throw new Error(imageError.message);}
 }
 return productId as string;
}
export async function createCatalogueProduct(formData:FormData){
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const s:any=await adminClient();
 await createTrilingualProduct(s,formData);
 revalidatePath("/admin");revalidatePath("/shop");revalidatePath("/");
}
export async function setProfileRole(formData:FormData){const s=await adminClient();const {error}=await s.rpc("admin_set_profile_role",{p_user_id:value(formData,"userId"),p_role:value(formData,"role")});if(error)throw new Error(error.message);revalidatePath("/admin");}
export async function assignDelivery(formData:FormData){const s=await adminClient();const {error}=await s.rpc("admin_assign_delivery",{p_order_id:value(formData,"orderId"),p_partner_id:value(formData,"partnerId")});if(error)throw new Error(error.message);revalidatePath("/admin");}

export async function createCategory(formData:FormData){const s=await adminClient();const {error}=await s.rpc("admin_create_category",{p_name:value(formData,"name"),p_locale:value(formData,"locale")||"hi",p_icon:value(formData,"icon")||undefined});if(error)throw new Error(error.message);revalidatePath("/admin");revalidatePath("/");}

export async function setListingStatus(formData:FormData){
 const s=await adminClient();
 const {error}=await s.rpc("admin_set_listing_status",{
  p_listing_id:value(formData,"listingId"),
  p_status:value(formData,"status") as "active"|"paused"|"suspended"|"out_of_stock"
 });
 if(error)throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/");
}
export async function setMarketActive(formData:FormData){
 const s=await adminClient();
 const {error}=await s.rpc("admin_set_market_active",{
  p_market_id:value(formData,"marketId"),
  p_is_active:value(formData,"isActive")==="true"
 });
 if(error)throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/");
}

export async function setMarketDeliveryCoverage(formData:FormData){
 const s=await adminClient();
 const {error}=await s.rpc("admin_set_market_delivery_coverage",{
  p_market_id:value(formData,"marketId"),
  p_is_verified:value(formData,"isVerified")==="true",
  p_notes:value(formData,"notes")||null
 });
 if(error) throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/");revalidatePath("/shop");
}

export async function createShop(formData:FormData){
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const s:any=await adminClient();
 const name=value(formData,"name"),marketId=value(formData,"marketId"),ownerName=value(formData,"ownerName"),ownerEmail=value(formData,"ownerEmail").toLowerCase(),phone=value(formData,"phone"),isMedicalShop=value(formData,"isMedicalShop")==="true",doctorVisitAvailable=value(formData,"doctorVisitAvailable")==="true";
 if(!name||!marketId||!ownerEmail)throw new Error("Shop name, market and owner email are required.");
 if(isMedicalShop&&!phone)throw new Error("Medical shop phone number is required.");
 const {error}=await s.rpc("admin_create_shop",{p_name:name,p_market_id:marketId,p_owner_name:ownerName||null,p_owner_email:ownerEmail,p_phone:phone||null,p_is_medical_shop:isMedicalShop,p_doctor_visit_available:doctorVisitAvailable});
 if(error)throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/shop");revalidatePath("/");
}

export async function updateMedicalVisitRequest(formData:FormData){
 const s=await adminClient();
 const id=value(formData,"requestId"),status=value(formData,"status");
 if(!id||!["requested","accepted","declined","completed","cancelled"].includes(status))throw new Error("Invalid medical visit request status.");
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {error}=await (s as any).from("medical_visit_requests").update({status}).eq("id",id);
 if(error)throw new Error(error.message);
 revalidatePath("/admin");
}
export async function updateAdminListing(formData:FormData){
 const s=await adminClient();
 const id=value(formData,"listingId"),price=Number(value(formData,"price")),unit=value(formData,"unit");
 if(!id||!Number.isFinite(price)||price<0||!unit||unit.length>32)throw new Error("Enter a valid listing price and unit.");
 const {error}=await s.from("shop_listings").update({price,unit}).eq("id",id);
 if(error)throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/");
}
export type ShopUpdateState={status:"idle"|"success"|"error";message:string};
export async function updateAdminShop(_previous:ShopUpdateState,formData:FormData):Promise<ShopUpdateState>{
 try{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s:any=await adminClient();
  const id=value(formData,"shopId"),name=value(formData,"name"),ownerName=value(formData,"ownerName"),ownerEmail=value(formData,"ownerEmail").toLowerCase(),phone=value(formData,"phone"),address=value(formData,"address"),description=value(formData,"description"),isMedicalShop=value(formData,"isMedicalShop")==="true",doctorVisitAvailable=value(formData,"doctorVisitAvailable")==="true";
  if(!id||name.length<2||ownerName.length<2||phone.replace(/\D/g,"").length<10||address.length<3||!ownerEmail)throw new Error("Enter complete shop details and a valid owner email.");
  if(isMedicalShop&&!phone)throw new Error("Medical shops must have a contact phone number.");
  const {error:ownerError}=await s.rpc("admin_set_shop_owner_email",{p_shop_id:id,p_owner_email:ownerEmail});
  if(ownerError)throw new Error(ownerError.message);
  const {error}=await s.from("shops").update({name,owner_name:ownerName,phone,address,description:description||null,is_medical_shop:isMedicalShop,doctor_visit_available:isMedicalShop&&doctorVisitAvailable,updated_at:new Date().toISOString()}).eq("id",id);
  if(error)throw new Error(error.message);
  revalidatePath("/admin");revalidatePath("/");revalidatePath("/shop");
  return {status:"success",message:"Shop details saved successfully."};
 }catch(error){return {status:"error",message:error instanceof Error?error.message:"Could not save shop details."};}
}

export async function adminAddShopListing(formData:FormData){
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const s:any=await adminClient();
 const shopId=value(formData,"shopId"),productId=value(formData,"productId"),price=Number(value(formData,"price")),unit=value(formData,"unit")||"kg";
 const image=formData.get("image");
 if(!shopId||!productId||!Number.isFinite(price)||price<0||!unit||unit.length>32)throw new Error("Select a product and enter a valid price.");
 if(image instanceof File&&image.size>0&&(image.size>1024*1024||!["image/jpeg","image/png","image/webp"].includes(image.type)))throw new Error("Choose a JPG, PNG or WebP image up to 1 MB.");
 const {data:shop,error:shopError}=await s.from("shops").select("id,status").eq("id",shopId).maybeSingle();
 if(shopError||!shop||shop.status!=="approved")throw new Error("Only approved shops can list products.");
 const {data:existing}=await s.from("shop_listings").select("id,image_path").eq("shop_id",shopId).eq("product_id",productId).maybeSingle();
 const {data:listing,error}=await s.from("shop_listings").upsert({shop_id:shopId,product_id:productId,price,unit,stock_quantity:999999,is_available:true,status:"active"},{onConflict:"shop_id,product_id"}).select("id,image_path").single();
 if(error||!listing)throw new Error(error?.message??"Could not add product.");
 if(image instanceof File&&image.size>0){
  const ext=image.type==="image/jpeg"?"jpg":image.type==="image/png"?"png":"webp";
  const path=`${shopId}/products/${listing.id}-${Date.now()}.${ext}`;
  const {error:uploadError}=await s.storage.from("marketplace-images").upload(path,image,{contentType:image.type,upsert:false});
  if(uploadError)throw new Error(uploadError.message);
  const {error:updateError}=await s.from("shop_listings").update({image_path:path}).eq("id",listing.id).eq("shop_id",shopId);
  if(updateError){await s.storage.from("marketplace-images").remove([path]);throw new Error(updateError.message);}
  if(existing?.image_path)await s.storage.from("marketplace-images").remove([existing.image_path]);
 }
 revalidatePath("/admin");revalidatePath("/");revalidatePath("/shop");
}

export async function adminCreateShopProduct(formData:FormData){
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const s:any=await adminClient();
 const shopId=value(formData,"shopId");
 if(!shopId)throw new Error("Select a shop.");
 const {data:shop,error:shopError}=await s.from("shops").select("id,status").eq("id",shopId).maybeSingle();
 if(shopError||!shop||shop.status!=="approved")throw new Error("Only approved shops can list products.");
 const price=Number(value(formData,"price")),stock=Number(value(formData,"stockQuantity")),unit=value(formData,"unit")||"kg";
 if(!Number.isFinite(price)||price<0||!Number.isFinite(stock)||stock<0||!unit||unit.length>32)throw new Error("Enter a valid price, stock quantity and unit.");
 const productId=await createTrilingualProduct(s,formData);
 const available=value(formData,"available")==="true"&&stock>0;
 const {data:listing,error}=await s.from("shop_listings").upsert({
  shop_id:shopId,product_id:productId,price,unit,stock_quantity:stock,
  is_available:available,status:available?"active":"out_of_stock"
 },{onConflict:"shop_id,product_id"}).select("id").single();
 if(error||!listing)throw new Error(error?.message??"Product was created but its shop listing could not be saved.");
 const image=formData.get("image");
 if(image instanceof File&&image.size>0){
  const {data:product}=await s.from("catalogue_products").select("image_path").eq("id",productId).maybeSingle();
  if(product?.image_path){
   const {error:imageError}=await s.from("shop_listings").update({image_path:product.image_path}).eq("id",listing.id).eq("shop_id",shopId);
   if(imageError)throw new Error(imageError.message);
  }
 }
 revalidatePath("/admin");revalidatePath("/");revalidatePath("/shop");
}

export async function assignShopMember(formData:FormData){
 const s=await adminClient();
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {error}=await (s as any).rpc("admin_assign_shop_member",{p_shop_id:value(formData,"shopId"),p_user_id:value(formData,"userId"),p_membership_role:value(formData,"membershipRole")||"owner"});
 if(error)throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/shop");
}

export async function assignPrescriptionDelivery(formData:FormData){
 const s=await adminClient();const orderId=value(formData,"orderId"),partnerId=value(formData,"partnerId");
 if(!orderId||!partnerId)throw new Error("Select a prescription order and delivery partner.");
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {error}=await (s as any).rpc("assign_prescription_delivery",{p_order_id:orderId,p_partner_id:partnerId});
 if(error)throw new Error(error.message);revalidatePath("/admin");revalidatePath("/delivery");revalidatePath("/orders");
}
export async function updateAdminPrescriptionStatus(formData:FormData){
 const s=await adminClient();const orderId=value(formData,"orderId"),status=value(formData,"status"),note=value(formData,"note");
 if(!orderId||!["rejected","packing","packed"].includes(status))throw new Error("Invalid prescription status.");
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {error}=await (s as any).rpc("set_prescription_status",{p_order_id:orderId,p_status:status,p_note:note||null});
 if(error)throw new Error(error.message);revalidatePath("/admin");revalidatePath("/shop");revalidatePath("/orders");
}


export async function cancelOrder(formData:FormData){
 const s=await adminClient();
 const orderId=value(formData,"orderId"),note=value(formData,"note");
 if(value(formData,"customerContacted")!=="true")throw new Error("Call the customer before cancelling this order.");
 if(!orderId||note.length<5)throw new Error("Enter the customer contact and cancellation reason.");
 const {error}=await s.rpc("admin_cancel_order",{p_order_id:orderId,p_note:note});
 if(error)throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/orders");revalidatePath("/");
}

export async function updateAdminOrderStatus(formData:FormData){
 const s=await adminClient();
 const orderId=value(formData,"orderId"),status=value(formData,"status"),note=value(formData,"note");
 const allowed=["pending","accepted","rejected","packing","packed","assigned","picked_up","out_for_delivery","delivered"];
 if(!orderId||!allowed.includes(status))throw new Error("Invalid order status.");
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {error}=await (s as any).rpc("admin_update_order_status",{p_order_id:orderId,p_status:status,p_note:note||null});
 if(error)throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/orders");revalidatePath("/delivery");revalidatePath("/shop");
}
