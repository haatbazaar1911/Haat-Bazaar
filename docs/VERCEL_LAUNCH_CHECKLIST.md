# Haat Bazaar — Pilot launch checklist

This repository is developed on `feature/pilot-foundation`. Do not deploy it to production until the checklist below is complete and the pilot owner approves release.

## Runtime configuration

Set these Vercel environment variables for Preview and Production only when ready to deploy:

- `NEXT_PUBLIC_SUPABASE_URL`: the Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the Supabase publishable key.

Never add a Supabase service-role or secret key to a `NEXT_PUBLIC_*` variable or commit secrets to Git.

## Email OTP sign-in

The app asks a new user for their name and email, sends an email OTP, verifies it, and creates/updates their profile. The first verified login creates the Supabase Auth user. The app stores the entered name in `public.profiles.full_name`.

In Supabase Dashboard:

1. Open Authentication → Providers → Email and enable email sign-in.
2. Open Authentication → Email Templates and configure the Magic Link template to send a code rather than a link. Use subject: `Your Haat Bazaar verification code`; body: `Your Haat Bazaar verification code is {{ .Token }}`.
3. Configure a production SMTP provider under Authentication → SMTP Settings. Use a verified sender/domain and test delivery, spam placement, and rate limits.
4. Under Authentication → URL Configuration, set the production Site URL and allow the exact local and production callback/redirect URLs used by the app.
5. Test new-account creation, returning-user login, wrong/expired OTP, resend, and a name with Hindi characters.

The development Supabase project may use its built-in email service for limited testing; production email delivery should use configured SMTP. Order-status email notifications are a separate integration and must not be represented as active until an email provider/notification worker is configured and tested.

## First administrator

The first admin must be granted through the Supabase SQL Editor after that person has signed in once with email OTP and their profile exists. Replace the email below with the approved admin email:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where lower(email) = lower('ADMIN_EMAIL_HERE');

update public.profiles
set role = 'admin', updated_at = now()
where id = (select id from auth.users where lower(email) = lower('ADMIN_EMAIL_HERE'));
```

Then sign out and sign in again so the new role is present in the refreshed JWT. Do not grant admin to an unverified account.

## Initial marketplace setup

1. Sign in as the first admin and open `/admin`.
2. Create the first real market (market name, district, village).
3. Add the approved master catalogue products. The catalogue is intentionally not prefilled with fake local shop inventory.
4. Invite shopkeepers to sign in and submit their shop applications at `/shop`.
5. Review and approve each shop. Suspended/rejected shops must not appear in customer search.
6. Approved shopkeepers add catalogue listings with their own price, unit, and stock. New products submitted by shops stay hidden until admin approval.
7. Assign delivery-partner roles to verified users from the admin page before assigning deliveries.

## Before production release

- Confirm the selected Supabase project is the intended production project, not the development project used during build.
- Apply the checked-in SQL migrations to the production project and verify RLS/security advisors.
- Configure production SMTP and complete OTP tests.
- Set Vercel environment variables and domain/auth redirect URLs.
- Complete an end-to-end test: customer OTP → browse → multi-shop cart → COD checkout → vendor accept/reject/pack → admin assign delivery → partner pickup/out-for-delivery/delivered → customer order tracking.
- Verify the ₹25 delivery charge is applied once per checkout, including multi-shop checkouts.
- Verify vendors cannot read customer phone/address and delivery partners only see assigned delivery details.
- Confirm backup/restore, support contact, privacy policy, terms, cancellation/refund rules, COD settlement and delivery-partner payment rules.
- Review accessibility, mobile browser behavior, performance, error handling, and production logs.
- Only merge to `main` and deploy after explicit pilot-owner approval.

## Current known launch dependencies

- Production SMTP and order-status email notification delivery are not configured.
- The first admin identity must be granted once through the SQL Editor.
- Real launch markets, master catalogue products, shops, delivery partners, and stock must be entered/approved by the admin.
- COD settlement, vendor commission, delivery-partner payout, cancellation/refund policy, and serviceability/minimum-order rules still require business decisions.
