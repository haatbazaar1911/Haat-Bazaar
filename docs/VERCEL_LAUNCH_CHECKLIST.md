# Haat Bazaar — Pilot launch checklist

Development happens on `feature/pilot-foundation`. Do not deploy to production until the checklist is complete and the pilot owner approves release.

## Deployment controls and release policy

- `vercel.json` sets `git.deploymentEnabled` to `false`, disabling automatic Vercel Git deployments for every branch. Ordinary Git pushes must not create Vercel Preview or Production deployments.
- Development and validation continue on feature branches. Keep `main` as the approved release branch.
- The `.github/workflows/release-production.yml` workflow is manual-only (`workflow_dispatch`), requires the production confirmation input, and refuses to deploy unless it is run from `main`.
- Before enabling the release workflow, add these GitHub Actions secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`. Protect the GitHub `production` environment with required reviewers.
- A production release is performed only after the pilot owner approves the release contents and explicitly confirms the production run. Never enable automatic deployment triggers.

## Runtime configuration

Set these Vercel environment variables for Preview and Production only when ready to deploy:

- `NEXT_PUBLIC_SUPABASE_URL`: the intended Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the Supabase publishable key.

Never add a Supabase service-role or secret key to a `NEXT_PUBLIC_*` variable or commit secrets to Git.

## Email OTP sign-in

The app asks every user for their name and email. Supabase sends an email OTP; after verification the app creates or updates `public.profiles.full_name`. The first verified email sign-in creates the Auth account. Returning users can use the same email and OTP flow.

In Supabase Dashboard:

1. Open Authentication → Providers → Email and enable email sign-in.
2. Open Authentication → Email Templates → Magic Link. To send a numeric OTP rather than a magic link, the template body must use `{{ .Token }}` (not `{{ .ConfirmationURL }}`). Suggested subject: `Your Haat Bazaar verification code`; suggested body: `Your Haat Bazaar verification code is {{ .Token }}`.
3. Configure a production SMTP provider under Authentication → SMTP Settings. Use a verified sender/domain and test delivery, spam placement, and rate limits.
4. Under Authentication → URL Configuration, set the production Site URL and allow the exact production domain. Add localhost only for local development.
5. Test new-account creation, returning-user login, wrong/expired OTP, rate limiting, and names containing Hindi characters.

The built-in Supabase email sender is suitable only for limited development/testing. Production OTP delivery needs a verified SMTP provider. Supabase documents that `{{ .Token }}` sends an OTP, while `{{ .ConfirmationURL }}` sends a link: https://supabase.com/docs/guides/auth/auth-email-templates.

Order-status email notifications are not yet connected to a transactional email provider. In-app order notifications are implemented; email delivery will be enabled after the provider and credentials are chosen and configured. Do not represent order email as active before an end-to-end delivery test.

## First administrator

The first admin must sign in once with email OTP so their profile exists. Then run this SQL in the intended Supabase project's SQL Editor, replacing the email with the approved admin email:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where lower(email) = lower('ADMIN_EMAIL_HERE');

update public.profiles
set role = 'admin', updated_at = now()
where id = (select id from auth.users where lower(email) = lower('ADMIN_EMAIL_HERE'));
```

Then sign out and sign in again so the role is present in the refreshed JWT. Never grant admin to an unverified account.

## Initial marketplace setup

1. Sign in as the first admin and open `/admin`.
2. Create the first real market (market name, district, village).
3. Add the approved master catalogue products. No fake local shop inventory is preloaded.
4. Ask shopkeepers to sign in and submit their shop applications at `/shop`.
5. Review and approve each shop. Pending, rejected and suspended shops must not appear in customer search.
6. Approved shopkeepers add catalogue listings with their own price, unit and stock. New products submitted by shops remain hidden until admin approval.
7. Assign delivery-partner roles to verified users from the admin page before assigning deliveries.
8. Confirm that the shopkeepers, delivery partners and first admin have correct role assignments.

## Pilot workflows

- Customer: browse a market without signing in, choose a shop for each catalogue product, build a multi-shop cart, sign in with email OTP, provide delivery details, place COD checkout and track the consolidated checkout plus shop-specific orders.
- Shopkeeper: apply for a shop, wait for approval, list catalogue products, submit new catalogue items for review, accept/reject orders and mark orders packed.
- Admin: create markets/categories/master products, approve/reject/suspend shops, review product submissions, assign delivery-partner roles and assign packed orders.
- Delivery partner: view only assigned deliveries and the delivery snapshot needed to complete them; progress assigned → picked up → out for delivery → delivered.

The delivery charge is ₹25 once per customer checkout, even if the checkout contains several shop orders. Checkout pricing, stock checks and order splitting run in a transactional database function.

## PWA and security

- The app includes a web manifest, SVG app icon, install metadata and a service worker.
- The service worker caches only the offline fallback and static assets; it does not cache authenticated pages, checkout data or API responses.
- Next.js sends baseline security headers. Recheck them against the final production domain and any third-party integrations.
- All public-schema tables must retain RLS. Admin role authorization uses trusted `app_metadata`, not user-editable user metadata.
- User profile role fields are not writable by normal users; only protected admin/shop workflows may change roles.
- Keep Supabase service-role/secret keys out of browser code and Git.

## Before production release

- Confirm the selected Supabase project is the intended production project, not the development project used during build.
- Apply every checked-in SQL migration to the production project in order; verify migration history, RLS and security/performance advisors.
- Configure production SMTP and complete email OTP tests.
- Set Vercel environment variables, production domain and Supabase auth redirect URLs.
- Complete an end-to-end test: customer OTP → browse → multi-shop cart → COD checkout → vendor accept/reject/pack → admin assign delivery → partner pickup/out-for-delivery/delivered → customer order tracking.
- Verify the ₹25 delivery charge is applied once per checkout, including multi-shop checkouts.
- Verify vendors cannot read customer phone/address and delivery partners only see assigned delivery details.
- Confirm backup/restore, support contact, privacy policy, terms, cancellation/refund rules, COD settlement and delivery-partner payment rules.
- Review accessibility, mobile browser behavior, performance, error handling, rate limits and production logs.
- Only merge to `main` and deploy after explicit pilot-owner approval.

## Current launch dependencies

- Production SMTP is not configured; numeric OTP sending depends on the Auth email template using `{{ .Token }}`.
- Order-status email notifications need a selected provider and integration; in-app notifications are implemented.
- The first admin identity must be granted once through the SQL Editor.
- Real launch markets, master catalogue products, shops, delivery partners and stock must be entered/approved by the admin.
- COD settlement, vendor commission, delivery-partner payout, cancellation/refund policy and serviceability/minimum-order rules still require business decisions.


## Progressive Saran district locality release

Release 1 uses one district-wide marketplace with locality-by-locality activation.

A locality must remain closed until all of the following are true:

- Delivery coverage has been physically/operationally verified and an admin records the coverage notes in the locality's delivery-readiness record.
- At least one shop in the locality is approved and open.
- At least one listing in that shop is active, available, and has stock greater than zero.
- The admin explicitly opens the locality after reviewing the readiness evidence.

The database enforces the verified-coverage and shop/listing prerequisites when a locality is opened. New markets default to closed. Removing delivery verification closes the locality again. Customers only receive active markets through the marketplace query.

For each additional locality, repeat the same readiness process. Do not activate the entire district as one switch.

Current development status at the time this section was added:
- Rampur Bazaar exists but is closed pending delivery verification and a real approved/open shop with live stock.
- Shri Ram General Store has catalogue listings prepared, but its owner is not yet verified and its listings remain unavailable until actual prices and stock are entered.
- Production Supabase, email OTP delivery, domain, and Vercel are not configured.


## Release 1 preparation update — 2026-12-02

Implemented on `feature/pilot-foundation` and applied to the development Supabase project:

- Progressive locality readiness record with admin-only delivery notes.
- Locality activation requires verified delivery coverage and an approved, open shop with at least one active, stocked listing.
- Localities automatically close if delivery verification is removed, or if the last qualifying shop/listing becomes unavailable.
- Shop applications can be submitted to a closed locality so shop onboarding can happen before launch.
- Authenticated users can discover market names for shop applications; customer marketplace screens still filter to active markets.
- Shop profile editing and shop open/closed control.
- Shopkeeper catalogue search and category filters, including child subcategories.
- Shopkeepers cannot reactivate listings suspended by an admin through direct listing updates or CSV upserts.
- CSV imports reject duplicate product IDs.
- Delivery readiness records are not readable by anonymous users.
- Security and health advisor checks returned no lints after these migrations.

Current operational blockers:
- Development Supabase currently has no Auth users or profiles; therefore there is not yet an admin login or a verified shop owner.
- Shri Ram General Store has 96 catalogue listings prepared, but all remain unavailable until its owner is verified and real prices/stock are entered.
- Rampur Bazaar remains closed until delivery coverage is verified and at least one approved/open shop has active stock.
- Email OTP delivery/SMTP and production Auth settings are not configured.
- Production Supabase and Vercel credentials/project are not configured.
- The latest feature-branch commits do not yet have a recorded CI run. Earlier CI passed on an older commit and a later older commit failed typecheck; the reported missing generated RPC types and implicit callback type were corrected afterwards, but the current head still requires a fresh CI run.
- Product image upload/storage and exact one-to-one reconciliation of every item shown in the uploaded screen recording remain release-candidate checks.

No changes have been merged to `main`; no Vercel deployment has been made.


## Screen-recording catalogue reconciliation — 2026-12-02

The uploaded 105-second shopkeeper screen recording was inspected frame-by-frame. The visible quick-add catalogue includes staples, vegetables, fruit, dairy, snacks/sweets, beverages, personal care, cleaning, household, stationery and puja products. The development catalogue was reconciled with items legible in the recording:

- Added Lemon / नींबू as a distinct product.
- Added Parle-G Biscuits / पारले-जी बिस्कुट as a distinct product, with search aliases.
- Added coriander-leaves search aliases to the existing Coriander product.
- Added a supporting index for delivery-coverage verifier lookups.

Verified development catalogue after reconciliation: 98 active products, 32 active categories, 196 English/Hindi translations. This is the complete set of clearly legible distinct products identified in the recording plus the existing broader catalogue; unclear or partially obscured entries should not be treated as verified exact transcription. No prices or stock were invented.

## Production-readiness verification — 2026-12-02

The following snapshot was checked directly against the development Supabase project and GitHub feature branch. It is a readiness baseline, not a production sign-off:

- Development catalogue: 98 active products, 32 active categories and 196 translations.
- Initial locality: Rampur Bazaar, Rampur, Saran, Bihar. The market is intentionally inactive until locality readiness is verified.
- Shri Ram General Store exists in that market with status `pending` and `is_open=false`.
- 96 shop listing rows are prepared, and all 96 are `out_of_stock` / unavailable. No price or stock values have been fabricated. They must remain unavailable until the real owner is verified and actual prices, units and stock are entered.
- Development Supabase currently has zero Auth users and zero profiles. The first admin and shop owner therefore still need verified OTP sign-in and role/membership setup.
- All 20 public tables have RLS enabled. Supabase Security Advisor and Health Advisor returned no lints. Performance Advisor reports informational unused-index notices and warnings about overlapping permissive policies on `markets` and `shop_listings`; these require a careful policy review, not blind removal.
- The current feature-branch HEAD had no GitHub Actions run or commit status at the time of this check. A fresh CI result is required before release-candidate sign-off.
- Production Supabase, production SMTP, production auth URLs, Vercel project/environment variables and production domain are not configured. No Vercel deployment has been made.

Do not open Rampur Bazaar or approve Shri Ram General Store solely to make the catalogue visible. First verify delivery coverage, verify the owner, enter actual listing prices/units/stock, then complete the locality readiness workflow. The development project must not be substituted for the production Supabase project.

## RLS policy hardening — 2026-12-02

A policy audit found overlapping permissive policies on `markets` and `shop_listings`. A corrective migration was applied to the development Supabase project and committed as `20261202235900_consolidate_market_and_listing_rls_policies.sql`:

- Anonymous users can discover active markets only; authenticated shop applicants can discover markets that are not yet open.
- Listing INSERT, UPDATE and DELETE permissions are separated. Shop members cannot insert, update or delete listings while the listing is admin-suspended; admins retain administrative control.
- The public listing SELECT policy continues to allow available listings and shop/admin-scoped reads.

Post-migration verification: Supabase Security Advisor = no issues; Health Advisor = no issues; Performance Advisor = no issues. RLS remains enabled on all 20 public tables. This was verified against the development project only; the same migration must be applied and verified on the future production project before launch.

## Production project provisioning — 2026-12-02 (latest status)

This section supersedes earlier statements in this checklist that production Supabase had not yet been created.

- Dedicated Supabase production project: `Haat Bazaar Production` (`islpyejbrhhnjnttrtvu`), region Mumbai (`ap-south-1`). The project creation quote was $0/month.
- All 37 checked-in database migrations on `feature/pilot-foundation` have been applied to this production project, including the follow-up removal of the legacy duplicate `shop_listings` ALL policy.
- Production catalogue was copied from the verified development catalogue: 98 products, 32 categories, 196 English/Hindi product translations and 64 category translations.
- Rampur Bazaar and Shri Ram General Store were copied as an initial pilot setup. Rampur Bazaar remains inactive; Shri Ram General Store remains pending and closed.
- 96 shop listings were copied. All 96 are explicitly `out_of_stock`, unavailable and have zero stock. No live price has been entered. Do not approve/open the shop or market until the owner is verified, real prices/units/stock are supplied, and delivery coverage is verified.
- All 20 public tables have RLS enabled. Production Security Advisor and Health Advisor return no lints. The overlapping listing ALL policy was removed; Performance Advisor now reports informational unused-index notices only.
- The temporary shop description does not contain the owner's email. The owner email is not stored in an arbitrary public shop field; link the shop only after that owner completes OTP sign-in.
- Production Supabase URL: `https://islpyejbrhhnjnttrtvu.supabase.co`. Use the project's publishable key as `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; retrieve it from Supabase when configuring Vercel. Never commit keys.

Still required before Vercel connection / production release:

- Configure a verified SMTP sender and production Supabase Auth email template using `{{ .Token }}`; set the final Site URL and redirect allow list after the production domain is chosen.
- Confirm the email/account that should become the first administrator. It must OTP sign in before its trusted `app_metadata.role` and profile role are provisioned.
- The Shri Ram General Store owner must OTP sign in using the agreed owner email, then be linked to the shop as its owner.
- Obtain and enter real prices, units and stock for the 96 listings. Keep them unavailable until that is done.
- Verify Rampur delivery coverage and record the evidence before opening the market.
- Complete end-to-end acceptance tests for OTP, customer checkout, multi-shop order splitting, vendor workflow, admin delivery assignment, delivery-partner workflow and customer tracking. The current GitHub CI covers TypeScript, ESLint and the Next.js production build; it is not a substitute for browser end-to-end tests.
- Finalize privacy/terms, cancellation/refund rules, COD settlement and delivery-partner payout operations.
- Connect Vercel only after these gates are complete and the pilot owner explicitly approves. No Vercel project has been connected and no deployment has been made.

