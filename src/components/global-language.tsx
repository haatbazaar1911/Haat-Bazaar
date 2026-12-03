"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Languages, ChevronDown } from "lucide-react";

type Locale = "en" | "hi" | "bho";

const translations: Record<Locale, Record<string, string>> = {
  en: {
    "नई दुकान का आवेदन":"New shop application",
    "दुकान का नाम":"Shop name",
    "मालिक का नाम":"Owner name",
    "मोबाइल नंबर":"Mobile number",
    "बाज़ार / क्षेत्र":"Market / area",
    "बाज़ार चुनें":"Choose a market",
    "दुकान का पता":"Shop address",
    "दुकान का परिचय":"Shop description",
    "दुकान आवेदन भेजें":"Submit shop application",
    "आपका आवेदन मिल गया है। Admin की मंज़ूरी के बाद दुकान ग्राहक बाज़ार में दिखाई देगी।":"Your application has been received. Your shop will appear in the customer marketplace after admin approval.",
    "मेरी दुकानें और orders":"My shops and orders",
    "अभी आपकी कोई दुकान पंजीकृत नहीं है। ऊपर आवेदन करें।":"You have no registered shops yet. Submit an application above.",
    "स्वीकृत":"Approved",
    "निलंबित":"Suspended",
    "अस्वीकृत":"Rejected",
    "मंज़ूरी लंबित":"Pending approval",
    "दुकान की जानकारी बदलें":"Edit shop details",
    "दुकान अभी ग्राहकों के लिए खुली है":"Shop is open to customers",
    "दुकान की जानकारी सेव करें":"Save shop details",
    "दुकान की फोटो":"Shop photo",
    "फोटो अपलोड करें":"Upload photo",
    "Catalogue से कई सामान जोड़ें":"Add products from catalogue",
    "एक साथ कई सामान चुनें, कीमत भरें और उपलब्धता चुनें। पहले से listed सामान नीचे दिखेंगे।":"Select multiple products, enter prices and availability. Existing listings are shown below.",
    "सामान खोजें — हिन्दी / English":"Search products — Hindi / English",
    "सभी categories":"All categories",
    "फ़िल्टर":"Filter",
    "रीसेट":"Reset",
    "पहले से सूचीबद्ध":"Already listed",
    "उपलब्ध":"Available",
    "चुने हुए सामान जोड़ें":"Add selected products",
    "CSV से bulk import":"Bulk import from CSV",
    "CSV Template डाउनलोड करें":"Download CSV template",
    "CSV Import करें":"Import CSV",
    "Catalogue में नया सामान नहीं है?":"Can't find a product in the catalogue?",
    "नया सामान Admin की मंज़ूरी तक ग्राहक को नहीं दिखेगा।":"New products remain hidden from customers until approved by an admin.",
    "सामान का नाम":"Product name",
    "भाषा":"Language",
    "इकाई":"Unit",
    "विवरण":"Description",
    "मंज़ूरी के लिए भेजें":"Submit for approval",
    "आपकी product listings":"Your product listings",
    "दाम सेव":"Save price",
    "स्थिति सेव करें":"Save status",
    "हटाएँ":"Remove",
    "ऑर्डर":"Orders",
    "ऑर्डर अपडेट":"Order updates",
    "दुकान आवेदन और नियंत्रण":"Shop applications and controls",
    "नई दुकान जोड़ें":"Add a shop",
    "नया बाज़ार जोड़ें":"Add a market",
    "नई श्रेणी बनाएं":"Create a category",
    "Master catalogue में सामान जोड़ें":"Add products to master catalogue",
    "बाज़ार का नाम हिन्दी में":"Market name in Hindi",
    "बाजार के नाम भोजपुरी में":"Market name in Bhojpuri",
    "ज़िला":"District",
    "गाँव / कस्बा":"Village / town",
    "बाज़ार बनाएं":"Create market",
    "दुकानदारों के लिए खुला":"Open for shopkeepers",
    "अभी बंद":"Currently closed",
    "डिलीवरी सत्यापित":"Delivery verified",
    "डिलीवरी सत्यापन बाकी":"Delivery verification pending",
    "डिलीवरी क्षेत्र / व्यवस्था का नोट":"Delivery area / operations note",
    "डिलीवरी सत्यापन हटाएँ":"Remove delivery verification",
    "डिलीवरी कवरेज सत्यापित करें":"Verify delivery coverage",
    "इस locality को बंद करें":"Close this locality",
    "Locality खोलें":"Open locality",
    "श्रेणी (वैकल्पिक)":"Category (optional)",
    "Catalogue में जोड़ें":"Add to catalogue",
    "दुकान की जानकारी संपादित करें":"Edit shop information",
    "मंज़ूर करें":"Approve",
    "अस्वीकार करें":"Reject",
    "निलंबित करें":"Suspend",
    "फिर सक्रिय करें":"Reactivate",
    "सदस्य जोड़ें":"Add member",
    "दुकान की product listings":"Shop product listings",
    "किसी दुकान की listing को रोकें या फिर सक्रिय करें।":"Pause or reactivate a shop listing.",
    "अभी कोई listing नहीं है।":"There are no listings yet.",
    "नए catalogue उत्पादों की समीक्षा":"Review new catalogue products",
    "कोई pending उत्पाद नहीं है।":"There are no pending products.",
    "User roles":"User roles",
    "Delivery partner या admin role केवल यहाँ से दें।":"Assign delivery partner or admin roles here only.",
    "नाम नहीं दिया":"Name not provided",
    "Role अपडेट":"Update role",
    "Doctor visit requests":"Doctor visit requests",
    "अभी कोई अनुरोध नहीं है।":"There are no requests yet.",
    "तारीख नहीं चुनी":"No date selected",
    "कोई अतिरिक्त जानकारी नहीं":"No additional information",
    "स्थिति अपडेट करें":"Update status",
    "Prescription medicine orders":"Prescription medicine orders",
    "अभी कोई order नहीं है।":"There are no orders yet.",
    "दुकान का कुल:":"Shop subtotal:",
    "Orders और delivery assignment":"Orders and delivery assignment",
    "दुकान":"Shop",
    "दुकानदार":"Shopkeeper",
    "अपनी दुकान जोड़ें":"Add your shop",
    "बाज़ार, catalogue, दुकानें, users और orders का संचालन।":"Manage markets, catalogue, shops, users and orders.",
    "खाता":"Account",
    "मेरे ऑर्डर":"My orders",
    "ऑर्डर इतिहास":"Order history",
    "डिलीवरी पता":"Delivery address",
    "सहेजे गए delivery addresses":"Saved delivery addresses",
    "अपना नाम और ईमेल दर्ज करें। पहली बार OTP सत्यापित करने पर आपका अकाउंट सक्रिय होगा; अगली बार इसी ईमेल से लॉगिन कर सकेंगे।":"Enter your name and email. Verify the OTP to activate your account; use the same email next time.",
    "अपना अकाउंट बनाएँ या लॉगिन करें":"Create your account or sign in",
    "ईमेल से सुरक्षित लॉगिन":"Secure email sign-in",
    "ईमेल पता":"Email address",
    "आपका पूरा नाम":"Full name",
    "ईमेल पर OTP भेजें":"Send email OTP",
    "सत्यापित करें और आगे बढ़ें":"Verify and continue",
    "ईमेल OTP दर्ज करें":"Enter email OTP",
    "ईमेल से मिला OTP":"Email OTP",
    "सत्यापित करें":"Verify",
    "भाषा चुनें":"Choose language",
    "बाज़ार पर वापस जाएँ":"Back to marketplace",
    "लॉगिन":"Sign in",
    "सामान":"Products",
    "दुकानें":"Shops",
    "कार्ट":"Cart",
    "खोजें":"Search",
    "आपका बाज़ार":"Your market",
    "अभी कोई नया अपडेट नहीं है।":"No new updates yet.",
    "अभी कोई ऑर्डर नहीं है।":"There are no orders yet.",
    "ऑर्डर दर्ज नहीं हो सका।":"Could not place your order.",
    "Install Haat Bazaar":"Install Haat Bazaar"
  
    "आपके orders": "Your orders",
    "अभी कोई order नहीं आया है।": "No orders have arrived yet.",
    "Order स्वीकारें": "Accept order",
    "पैकिंग शुरू करें": "Start packing",
    "Packed करें": "Mark packed",
    "डिलीवरी के लिए भेजें": "Send for delivery",
    "आपको सौंपे गए orders और delivery status यहीं संभालें।": "Manage assigned orders and delivery status here.",
    "अभी कोई delivery assign नहीं हुई है।": "No delivery has been assigned yet.",
    "पहचान:": "Landmark:",
    "नोट (वैकल्पिक)": "Note (optional)",
    "दुकान से सामान ले लिया": "Picked up from shop",
    "ग्राहक को डिलीवर कर दिया": "Mark delivered to customer",
    "एक checkout में चुनी गई सभी दुकानों के ऑर्डर और उनकी स्थिति।": "Orders from every shop in one checkout and their current status.",
    "अभी आपका कोई ऑर्डर नहीं है।": "You have no orders yet.",
    "पर्चे से दवा के अनुरोध": "Prescription medicine requests",
    "अभी कोई prescription request नहीं है।": "There are no prescription requests yet.",
    "डिलीवरी (एक बार)": "Delivery (once)",
    "कुल · Cash on Delivery": "Total · Cash on Delivery",
    "दुकान जोड़ें (मंज़ूरी लंबित)": "Add shop (pending approval)",
    "खोलने के लिए verified delivery coverage और कम-से-कम एक approved shop में active stock ज़रूरी है।": "To open a locality, delivery coverage must be verified and at least one approved shop must have active stock.",
    "दुकान स्वीकृत होने के बाद catalogue सामान और कीमतें जोड़ सकेंगे।": "After your shop is approved, you can add catalogue products and prices.",
    "दुकान आईडी:": "Shop ID:",
    "दुबारा जोड़ें": "Add again",
  hi: {},
  bho: {}
};

const hindi: Record<string,string> = {
    "New shop application":"नई दुकान का आवेदन",
    "Shop name":"दुकान का नाम",
    "Owner name":"मालिक का नाम",
    "Mobile number":"मोबाइल नंबर",
    "Market / area":"बाज़ार / क्षेत्र",
    "Choose a market":"बाज़ार चुनें",
    "Shop address":"दुकान का पता",
    "Shop description":"दुकान का परिचय",
    "Submit shop application":"दुकान आवेदन भेजें",
    "Your application has been received. Your shop will appear in the customer marketplace after admin approval.":"आपका आवेदन मिल गया है। Admin की मंज़ूरी के बाद दुकान ग्राहक बाज़ार में दिखाई देगी।",
    "My shops and orders":"मेरी दुकानें और orders",
    "You have no registered shops yet. Submit an application above.":"अभी आपकी कोई दुकान पंजीकृत नहीं है। ऊपर आवेदन करें।",
    "Approved":"स्वीकृत",
    "Suspended":"निलंबित",
    "Rejected":"अस्वीकृत",
    "Pending approval":"मंज़ूरी लंबित",
    "Edit shop details":"दुकान की जानकारी बदलें",
    "Shop is open to customers":"दुकान अभी ग्राहकों के लिए खुली है",
    "Save shop details":"दुकान की जानकारी सेव करें",
    "Upload photo":"फोटो अपलोड करें",
    "Add products from catalogue":"Catalogue से कई सामान जोड़ें",
    "Select multiple products, enter prices and availability. Existing listings are shown below.":"एक साथ कई सामान चुनें, कीमत भरें और उपलब्धता चुनें। पहले से listed सामान नीचे दिखेंगे।",
    "Search products — Hindi / English":"सामान खोजें — हिन्दी / English",
    "All categories":"सभी categories",
    "Filter":"फ़िल्टर",
    "Reset":"रीसेट",
    "Already listed":"पहले से सूचीबद्ध",
    "Available":"उपलब्ध",
    "Add selected products":"चुने हुए सामान जोड़ें",
    "Bulk import from CSV":"CSV से bulk import",
    "Download CSV template":"CSV Template डाउनलोड करें",
    "Import CSV":"CSV Import करें",
    "Can't find a product in the catalogue?":"Catalogue में नया सामान नहीं है?",
    "New products remain hidden from customers until approved by an admin.":"नया सामान Admin की मंज़ूरी तक ग्राहक को नहीं दिखेगा।",
    "Product name":"सामान का नाम",
    "Language":"भाषा",
    "Unit":"इकाई",
    "Description":"विवरण",
    "Submit for approval":"मंज़ूरी के लिए भेजें",
    "Your product listings":"आपकी product listings",
    "Save price":"दाम सेव",
    "Save status":"स्थिति सेव करें",
    "Remove":"हटाएँ",
    "Shop applications and controls":"दुकान आवेदन और नियंत्रण",
    "Add a shop":"नई दुकान जोड़ें",
    "Add a market":"नया बाज़ार जोड़ें",
    "Create a category":"नई श्रेणी बनाएं",
    "Add products to master catalogue":"Master catalogue में सामान जोड़ें",
    "Market name in Hindi":"बाज़ार का नाम हिन्दी में",
    "Market name in Bhojpuri":"बाजार के नाम भोजपुरी में",
    "District":"ज़िला",
    "Village / town":"गाँव / कस्बा",
    "Create market":"बाज़ार बनाएं",
    "Open for shopkeepers":"दुकानदारों के लिए खुला",
    "Currently closed":"अभी बंद",
    "Delivery verified":"डिलीवरी सत्यापित",
    "Delivery verification pending":"डिलीवरी सत्यापन बाकी",
    "Delivery area / operations note":"डिलीवरी क्षेत्र / व्यवस्था का नोट",
    "Remove delivery verification":"डिलीवरी सत्यापन हटाएँ",
    "Verify delivery coverage":"डिलीवरी कवरेज सत्यापित करें",
    "Close this locality":"इस locality को बंद करें",
    "Open locality":"Locality खोलें",
    "Category (optional)":"श्रेणी (वैकल्पिक)",
    "Add to catalogue":"Catalogue में जोड़ें",
    "Edit shop information":"दुकान की जानकारी संपादित करें",
    "Approve":"मंज़ूर करें",
    "Reject":"अस्वीकार करें",
    "Suspend":"निलंबित करें",
    "Reactivate":"फिर सक्रिय करें",
    "Add member":"सदस्य जोड़ें",
    "Shop product listings":"दुकान की product listings",
    "Pause or reactivate a shop listing.":"किसी दुकान की listing को रोकें या फिर सक्रिय करें।",
    "There are no listings yet.":"अभी कोई listing नहीं है।",
    "Review new catalogue products":"नए catalogue उत्पादों की समीक्षा",
    "There are no pending products.":"कोई pending उत्पाद नहीं है।",
    "User roles":"User roles",
    "Assign delivery partner or admin roles here only.":"Delivery partner या admin role केवल यहाँ से दें।",
    "Name not provided":"नाम नहीं दिया",
    "Update role":"Role अपडेट",
    "There are no requests yet.":"अभी कोई अनुरोध नहीं है।",
    "No date selected":"तारीख नहीं चुनी",
    "No additional information":"कोई अतिरिक्त जानकारी नहीं",
    "Update status":"स्थिति अपडेट करें",
    "There are no orders yet.":"अभी कोई order नहीं है।",
    "Shop subtotal:":"दुकान का कुल:",
    "Orders and delivery assignment":"Orders और delivery assignment",
    "Manage markets, catalogue, shops, users and orders.":"बाज़ार, catalogue, दुकानें, users और orders का संचालन।",
    "Account":"खाता",
    "My orders":"मेरे ऑर्डर",
    "Order history":"ऑर्डर इतिहास",
    "Email address":"ईमेल पता",
    "Full name":"आपका पूरा नाम",
    "Send email OTP":"ईमेल पर OTP भेजें",
    "Verify and continue":"सत्यापित करें और आगे बढ़ें",
    "Enter email OTP":"ईमेल OTP दर्ज करें",
    "Choose language":"भाषा चुनें",
    "Back to marketplace":"बाज़ार पर वापस जाएँ",
    "Sign in":"लॉगिन",
    "Products":"सामान",
    "Shops":"दुकानें",
    "Cart":"कार्ट",
    "Search":"खोजें",
    "Your market":"आपका बाज़ार",
    "No new updates yet.":"अभी कोई नया अपडेट नहीं है।",
    "Could not place your order.":"ऑर्डर दर्ज नहीं हो सका।"
  
    "Your orders": "आपके orders",
    "No orders have arrived yet.": "अभी कोई order नहीं आया है।",
    "Accept order": "Order स्वीकारें",
    "Reject order": "अस्वीकार करें",
    "Start packing": "पैकिंग शुरू करें",
    "Mark packed": "Packed करें",
    "Send for delivery": "डिलीवरी के लिए भेजें",
    "Manage assigned orders and delivery status here.": "आपको सौंपे गए orders और delivery status यहीं संभालें।",
    "No delivery has been assigned yet.": "अभी कोई delivery assign नहीं हुई है।",
    "Delivery address": "डिलीवरी पता",
    "Landmark:": "पहचान:",
    "Note (optional)": "नोट (वैकल्पिक)",
    "Picked up from shop": "दुकान से सामान ले लिया",
    "Mark delivered to customer": "ग्राहक को डिलीवर कर दिया",
    "Orders from every shop in one checkout and their current status.": "एक checkout में चुनी गई सभी दुकानों के ऑर्डर और उनकी स्थिति।",
    "You have no orders yet.": "अभी आपका कोई ऑर्डर नहीं है।",
    "Prescription medicine requests": "पर्चे से दवा के अनुरोध",
    "There are no prescription requests yet.": "अभी कोई prescription request नहीं है।",
    "Delivery (once)": "डिलीवरी (एक बार)",
    "Total · Cash on Delivery": "कुल · Cash on Delivery",
    "Add shop (pending approval)": "दुकान जोड़ें (मंज़ूरी लंबित)",
    "To open a locality, delivery coverage must be verified and at least one approved shop must have active stock.": "खोलने के लिए verified delivery coverage और कम-से-कम एक approved shop में active stock ज़रूरी है।",
    "After your shop is approved, you can add catalogue products and prices.": "दुकान स्वीकृत होने के बाद catalogue सामान और कीमतें जोड़ सकेंगे।",
    "Shop ID:": "दुकान आईडी:",
};

const bhojpuri: Record<string,string> = {
    "New shop application":"नया दुकान के आवेदन",
    "Shop name":"दुकान के नाम",
    "Owner name":"मालिक के नाम",
    "Mobile number":"मोबाइल नंबर",
    "Market / area":"बाजार / इलाका",
    "Choose a market":"बाजार चुनीं",
    "Shop address":"दुकान के पता",
    "Shop description":"दुकान के परिचय",
    "Submit shop application":"दुकान के आवेदन भेजीं",
    "Your application has been received. Your shop will appear in the customer marketplace after admin approval.":"रउरा आवेदन मिल गइल बा। Admin के मंजूरी के बाद दुकान ग्राहक बाजार में देखाई।",
    "My shops and orders":"हमार दुकान आ ऑर्डर",
    "You have no registered shops yet. Submit an application above.":"अभी रउरा कवनो दुकान दर्ज नइखे। ऊपर आवेदन भरीं।",
    "Approved":"मंजूर",
    "Suspended":"रोकल गइल",
    "Rejected":"नामंजूर",
    "Pending approval":"मंजूरी बाकी बा",
    "Edit shop details":"दुकान के जानकारी बदलीं",
    "Shop is open to customers":"दुकान ग्राहक खातिर खुलल बा",
    "Save shop details":"दुकान के जानकारी सेव करीं",
    "Upload photo":"फोटो अपलोड करीं",
    "Add products from catalogue":"कैटलॉग से सामान जोड़ीं",
    "Select multiple products, enter prices and availability. Existing listings are shown below.":"एक साथ कई गो सामान चुनीं, दाम आ उपलब्धता भरीं। पहिले से जोड़ल सामान नीचे बा।",
    "Search products — Hindi / English":"सामान खोजीं — हिन्दी / English",
    "All categories":"सब श्रेणी",
    "Filter":"छाँटीं",
    "Reset":"फेर से सेट करीं",
    "Already listed":"पहिले से जोड़ल बा",
    "Available":"उपलब्ध बा",
    "Add selected products":"चुनल सामान जोड़ीं",
    "Bulk import from CSV":"CSV से एक साथ जोड़ीं",
    "Download CSV template":"CSV नमूना डाउनलोड करीं",
    "Import CSV":"CSV आयात करीं",
    "Can't find a product in the catalogue?":"कैटलॉग में सामान नइखे?",
    "New products remain hidden from customers until approved by an admin.":"नया सामान Admin के मंजूरी तक ग्राहक के ना देखाई।",
    "Product name":"सामान के नाम",
    "Language":"भाषा",
    "Unit":"इकाई",
    "Description":"विवरण",
    "Submit for approval":"मंजूरी खातिर भेजीं",
    "Your product listings":"रउरा सामान के सूची",
    "Save price":"दाम सेव करीं",
    "Save status":"स्थिति सेव करीं",
    "Remove":"हटाईं",
    "Shop applications and controls":"दुकान के आवेदन आ नियंत्रण",
    "Add a shop":"नया दुकान जोड़ीं",
    "Add a market":"नया बाजार जोड़ीं",
    "Create a category":"श्रेणी बनाईं",
    "Add products to master catalogue":"मुख्य कैटलॉग में सामान जोड़ीं",
    "Market name in Hindi":"बाजार के नाम हिन्दी में",
    "Market name in Bhojpuri":"बाजार के नाम भोजपुरी में",
    "District":"जिला",
    "Village / town":"गाँव / कस्बा",
    "Create market":"बाजार बनाईं",
    "Open for shopkeepers":"दुकानदार खातिर खुलल",
    "Currently closed":"अभी बंद बा",
    "Delivery verified":"डिलीवरी जांचल गइल",
    "Delivery verification pending":"डिलीवरी जांच बाकी बा",
    "Delivery area / operations note":"डिलीवरी इलाका / व्यवस्था के नोट",
    "Remove delivery verification":"डिलीवरी जांच हटाईं",
    "Verify delivery coverage":"डिलीवरी इलाका जांचीं",
    "Close this locality":"ई इलाका बंद करीं",
    "Open locality":"इलाका खोलीं",
    "Category (optional)":"श्रेणी (जरूरी नइखे)",
    "Add to catalogue":"कैटलॉग में जोड़ीं",
    "Edit shop information":"दुकान के जानकारी बदलीं",
    "Approve":"मंजूर करीं",
    "Reject":"नामंजूर करीं",
    "Suspend":"रोक दीं",
    "Reactivate":"फेर चालू करीं",
    "Add member":"सदस्य जोड़ीं",
    "Shop product listings":"दुकान के सामान सूची",
    "Pause or reactivate a shop listing.":"दुकान के सामान रोकल या फेर चालू करीं।",
    "There are no listings yet.":"अभी कवनो सामान सूची में नइखे।",
    "Review new catalogue products":"नया कैटलॉग सामान जांचीं",
    "There are no pending products.":"कवनो सामान मंजूरी खातिर बाकी नइखे।",
    "User roles":"यूजर के भूमिका",
    "Assign delivery partner or admin roles here only.":"Delivery partner या admin के भूमिका इहाँ से ही दीं।",
    "Name not provided":"नाम नइखे दिहल",
    "Update role":"भूमिका बदलीं",
    "There are no requests yet.":"अभी कवनो अनुरोध नइखे।",
    "No date selected":"तारीख नइखे चुनल",
    "No additional information":"अतिरिक्त जानकारी नइखे",
    "Update status":"स्थिति बदलीं",
    "There are no orders yet.":"अभी कवनो ऑर्डर नइखे।",
    "Shop subtotal:":"दुकान के कुल:",
    "Orders and delivery assignment":"ऑर्डर आ डिलीवरी सौंपल",
    "Manage markets, catalogue, shops, users and orders.":"बाजार, कैटलॉग, दुकान, यूजर आ ऑर्डर के काम संभालीं।",
    "Account":"खाता",
    "My orders":"हमार ऑर्डर",
    "Order history":"ऑर्डर के इतिहास",
    "Email address":"ईमेल पता",
    "Full name":"रउरा पूरा नाम",
    "Send email OTP":"ईमेल पर OTP भेजीं",
    "Verify and continue":"सत्यापित करीं आ आगे बढ़ीं",
    "Enter email OTP":"ईमेल OTP डालीं",
    "Choose language":"भाषा चुनीं",
    "Back to marketplace":"बाजार पर वापस जाईं",
    "Sign in":"लॉगिन",
    "Products":"सामान",
    "Shops":"दुकान",
    "Cart":"कार्ट",
    "Search":"खोजीं",
    "Your market":"रउरा बाजार",
    "No new updates yet.":"अभी कवनो नया अपडेट नइखे।",
    "Could not place your order.":"ऑर्डर दर्ज ना हो सकल।"
  
,
};

translations.hi = hindi;
translations.bho = bhojpuri;

const textOrigins = new WeakMap<Text, { original: string; last: string }>();

function applyTranslations(locale: Locale) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const textNode = node as Text;
    if (!textNode.parentElement || textNode.parentElement.closest("[data-no-translate],script,style")) continue;
    const raw = textNode.textContent ?? "";
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const previous = textOrigins.get(textNode);
    const original = previous && trimmed === previous.last ? previous.original : trimmed;
    const translated = locale === "en"
      ? (translations.en[original] ?? original)
      : locale === "hi"
        ? (hindi[original] ?? original)
        : (bhojpuri[original] ?? (translations.en[original] ? (bhojpuri[translations.en[original]] ?? translations.en[original]) : original));
    const leading = raw.slice(0, raw.indexOf(trimmed));
    const trailing = raw.slice(raw.indexOf(trimmed) + trimmed.length);
    if (translated !== trimmed) textNode.textContent = leading + translated + trailing;
    textOrigins.set(textNode, { original, last: translated });
  }
  document.querySelectorAll<HTMLElement>("input[placeholder],textarea[placeholder],button[aria-label],a[aria-label],input[title],button[title]").forEach(el => {
    for (const attr of ["placeholder","aria-label","title"] as const) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      const key = "original" + attr;
      const original = el.dataset[key] ?? value;
      el.dataset[key] = original;
      const translated = locale === "en" ? (translations.en[original] ?? original) : locale === "hi" ? (hindi[original] ?? original) : (bhojpuri[original] ?? (translations.en[original] ? (bhojpuri[translations.en[original]] ?? translations.en[original]) : original));
      if (translated !== value) el.setAttribute(attr, translated);
    }
  });
}

export default function GlobalLanguage() {
  const pathname = usePathname();
  const [locale, setLocale] = useState<Locale>("en");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const saved = window.localStorage.getItem("haat-bazaar-locale");
    const initial: Locale = saved === "hi" || saved === "bho" ? saved : "en";
    setLocale(initial);
    document.documentElement.lang = initial;
    const apply = () => applyTranslations(initial);
    apply();
    const observer = new MutationObserver(() => applyTranslations((window.localStorage.getItem("haat-bazaar-locale") as Locale) || "en"));
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "title"] });
    const syncLocale = (event: Event) => { const next = (event as CustomEvent<Locale>).detail; if (next === "en" || next === "hi" || next === "bho") { setLocale(next); document.documentElement.lang = next; applyTranslations(next); } };
    window.addEventListener("haat-bazaar-locale-change", syncLocale);
    return () => { observer.disconnect(); window.removeEventListener("haat-bazaar-locale-change", syncLocale); };
  }, []);
  function changeLanguage(next: Locale) {
    setLocale(next);
    window.localStorage.setItem("haat-bazaar-locale", next);
    document.cookie = `haat-bazaar-locale=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    window.dispatchEvent(new CustomEvent("haat-bazaar-locale-change", { detail: next }));
    applyTranslations(next);
    setOpen(false);
  }
  if (pathname === "/") return null;
  return <div data-no-translate className="fixed right-4 top-4 z-[120]">
    <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-label="Choose language" className="flex items-center gap-2 rounded-full border border-[#d8e2d8] bg-white/95 px-3 py-2 text-sm font-semibold text-[#174c38] shadow-lg backdrop-blur">
      <Languages size={16}/>{locale === "en" ? "English" : locale === "hi" ? "हिन्दी" : "भोजपुरी"}<ChevronDown size={14}/>
    </button>
    {open && <div className="mt-2 min-w-40 overflow-hidden rounded-xl border bg-white p-1 shadow-xl">
      {([{id:"en",label:"English"},{id:"hi",label:"हिन्दी"},{id:"bho",label:"भोजपुरी"}] as const).map(option=><button key={option.id} type="button" onClick={() => changeLanguage(option.id)} className={`block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-emerald-50 ${locale===option.id?"font-bold text-[#174c38]":""}`}>{option.label}{locale===option.id?" ✓":""}</button>)}
    </div>}
  </div>;
}
