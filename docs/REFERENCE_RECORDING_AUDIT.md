# Haat Bazaar reference recording audit

Date: 2026-12-02  
Reference: user-provided screen recording `Screen_Recording_20261202_204137_Chrome(1).mp4` (approximately 105 seconds).  
Target branch: `feature/pilot-foundation`

This document records only screens and interactions visible in the supplied recording. It is an implementation acceptance checklist, not a claim that parity has been achieved.

## Customer marketplace screens observed

- [ ] Compact mobile-first sticky header with Haat Bazaar mark/name and tagline.
- [ ] Market selector (recording shows रामपुर) and language selector (recording shows हिन्दी).
- [ ] Intro/hero banner in Hindi.
- [ ] Four trust/value tiles: 0% commission; no hidden fees; pay for what you order with ₹25 delivery; transparent pricing before checkout.
- [ ] Promotional/announcement carousel with pagination and previous/next controls.
- [ ] Offers section with offer cards, discount labels, descriptions, eligibility/minimum-order details, and shop-offer action.
- [ ] Market identity card with location and district (recording shows रामपुर, Saran, Bihar).
- [ ] Local shops / delivery information and a prominent “दुकानदार हैं? अपनी दुकान जोड़ें” action.
- [ ] “Your orders” panel with a link/action to check order status and an empty state.
- [ ] Shop/category discovery area, including category tiles with icons (किराना, सब्ज़ियाँ, खाना, जनरल स्टोर).
- [ ] Shop cards showing shop name, shop type, available product count and navigation.
- [ ] Shop-specific product cards with product name, shop name, category, price/unit and action to view/order from that shop.
- [ ] Explain that prices/availability are provided by shopkeepers and can change; customer should confirm with the shop before ordering (as shown in recording).
- [ ] Preserve mobile layout, cream/off-white surfaces, dark green brand colour, rounded cards and compact spacing.

## Shopkeeper portal screens observed

- [ ] Separate merchant sign-in screen with email address and six-digit email code; no password/mobile OTP.
- [ ] Shop dashboard greeting and language selection.
- [ ] Manage your shop panel with edit-shop-details action and explanation that approval remains in place when details are updated.
- [ ] Add-a-product section explaining catalogue items publish immediately and images are optional.
- [ ] Quick add from catalogue: search field, category filter, product rows with checkbox, bilingual product/category details, unit and per-item rate input.
- [ ] Multi-select count and “Add selected products” action.
- [ ] Existing products already listed in the shop are clearly marked and cannot be added twice.
- [ ] Bulk CSV import: download CSV template, choose file, explain required/optional columns and 200-product limit, import valid products and cancel action.
- [ ] Custom product form with product name, Hindi name, category, subcategory, price, unit, emoji fallback and remaining visible fields.
- [ ] Product listing management cards with product image/emoji, price/unit/category, live/removed and in-stock/out-of-stock status.
- [ ] Per-product actions: Edit, Out of stock / restore stock, Remove.
- [ ] Shop orders section with order count and order details/actions.

## What the current pilot code already covers

- Mobile-responsive marketplace shell, Haat Bazaar branding and green/cream visual palette.
- Market selector, Hindi-first catalogue, category filters, search and grouped catalogue products with shop prices.
- Shop choice, multi-shop cart, COD checkout, and one ₹25 delivery charge per customer checkout.
- Customer orders page and shopkeeper email OTP sign-in.
- Shop application, approved-shop catalogue listing, new-product submission for admin review, and shop order workflow.
- Admin catalogue/shop/listing/user/order controls exist in a separate admin page.

## Confirmed gaps from source-code comparison

### Customer UI
- Current home page is a generic hero + product grid, not the recording's complete information hierarchy.
- No language selector in the customer header.
- No announcement carousel or promotional offer cards.
- No four-tile trust/value strip as shown in the recording.
- No market identity/merchant CTA/Your orders block in the same order and visual treatment as the reference.
- No category icon tiles or shop directory/shop-specific product browsing screen matching the reference.
- Current product experience groups catalogue items by available shop; the recording also exposes shop-first browsing and shop-specific cards. Both discovery paths should be supported.

### Shopkeeper UI
- Current shop page uses a simple one-product dropdown and one-at-a-time listing form; the recording uses searchable checkbox-based multi-select with individual rate fields.
- CSV template download/import is not implemented.
- Listing management with edit, out-of-stock/restore, and remove actions is not implemented in the shopkeeper page.
- Edit shop details flow is not implemented in the shopkeeper page.
- The current custom product submission is a reduced form and does not match the richer product form shown in the recording.
- The current portal is not organized as the same dashboard flow/visual hierarchy as the recording.

### Not shown in this recording
- Admin dashboard workflows and delivery-partner workflows are not demonstrated in the supplied video. Their parity must be checked against separate reference material or the user's written requirements; do not infer screen details from this recording.

## Acceptance approach

1. Rebuild the customer home information hierarchy and add shop-first discovery while preserving secure checkout and catalogue-first price comparison.
2. Rebuild the shopkeeper dashboard around bulk catalogue selection, CSV import, custom product submission and listing management.
3. Verify every visible action against server-side permissions and database constraints; do not add UI-only fake actions.
4. Run typecheck, lint and production build after each implementation batch.
5. Keep work on `feature/pilot-foundation`; do not merge to `main`, connect Vercel, or deploy until the user approves release readiness.
