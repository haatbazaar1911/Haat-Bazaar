# Haat Bazaar

**Apne Bazaar Se, Apne Ghar Tak.**

Haat Bazaar is a mobile-first, multi-vendor local marketplace for rural and neighbourhood markets in India. Customers browse a shared catalogue, compare the same product across local shops, choose a shop for each item, and place one consolidated Cash on Delivery checkout.

## Pilot scope

- Customer marketplace with market selection, product search, category filters and shop-by-shop price comparison.
- One master catalogue product card with multiple shop listings and prices.
- Multi-shop cart and one checkout-level delivery fee of **₹25 per customer checkout**.
- Transactional COD checkout with server-side price/stock validation, stock reservation and shop-wise order splitting.
- Email OTP sign-in: customer enters their name and email, verifies a one-time code, and gets a profile.
- Shop application and admin approval; approved shopkeepers can list existing catalogue products.
- New product submissions stay hidden until admin review.
- Admin market/category/catalogue management, shop approval/suspension, listing controls, user role management and delivery assignment.
- Shop order accept/reject/pack workflow.
- Delivery-partner assigned-order workflow and customer order tracking.
- In-app order notifications and audit logging.
- Hindi-first responsive PWA with an offline fallback for connectivity loss.

## Technology

- Next.js App Router, React and TypeScript
- Supabase PostgreSQL, Auth and Row Level Security
- Supabase SSR clients via `@supabase/ssr`
- Tailwind CSS and Lucide icons
- Vercel hosting after pilot approval

## Local development

1. Use Node.js 22 or newer and npm 10.9.9.
2. Copy `.env.example` to `.env.local`.
3. Add the Supabase development project's URL and publishable key.
4. Install dependencies with `npm ci`.
5. Run `npm run dev`.
6. Check `npm run typecheck`, `npm run lint` and `npm run build` before proposing changes.

Do not add service-role or secret keys to browser environment variables. Never commit `.env.local`.

## Database

The ordered migrations in `supabase/migrations/` are the source of truth for database changes. `supabase/schema.sql` documents the original table foundation; apply the timestamped migrations in order to reproduce the current database. `supabase/seed.sql` safely adds six starter categories and 29 English/Hindi grocery catalogue products without creating fake markets, shops, prices or stock.

The development Supabase project is separate from production. Production migrations must be applied and verified against the intended production project before launch.

All public tables use RLS. Privileged implementations are kept in the non-exposed `private` schema and called through authenticated public wrappers. Role authorization uses trusted `app_metadata`; normal users cannot edit their own profile role.

## Email OTP

The login UI collects a full name and email address and requests a Supabase email OTP. Supabase creates a pending Auth user; a database trigger creates that user's profile from the submitted name. After OTP verification the account is active, and returning sign-ins refresh the profile name.

For numeric OTP delivery, the Supabase Auth Magic Link email template must use `{{ .Token }}`, not `{{ .ConfirmationURL }}`. Production SMTP and the final Site URL/redirect allow list must be configured in the Supabase Dashboard. See [the launch checklist](docs/VERCEL_LAUNCH_CHECKLIST.md).

In-app order notifications are implemented. Order-status email delivery is not enabled until an email provider and credentials are selected and tested. Bhojpuri catalogue translations are intentionally pending native review.

## Development and release branches

- `main` is the stable release branch.
- Pilot work stays on `feature/pilot-foundation`.
- Fixes use `fix/*`.
- GitHub Actions runs type checking, linting and a production build. The workflow creates and commits a dependency lockfile on the development branch if one is not present.
- Do not deploy Vercel previews or production builds during pilot development.
- Do not merge to `main` or deploy until the pilot owner explicitly approves.

## Launch checklist

See [docs/VERCEL_LAUNCH_CHECKLIST.md](docs/VERCEL_LAUNCH_CHECKLIST.md) for Supabase setup, email OTP configuration, first-admin provisioning, initial market/catalogue setup and production checks.

## Business rules not yet finalized

The pilot uses COD only. Vendor commission, COD settlement/remittance, delivery-partner payouts, cancellation/refund rules, serviceability, minimum order value and any future online payment method still need owner decisions before a public launch.
