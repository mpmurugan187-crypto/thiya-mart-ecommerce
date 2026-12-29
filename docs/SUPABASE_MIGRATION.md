# THIYA MART — Supabase migration plan

## Status

Preparation only. The production `main` branch and existing Netlify deployment must remain unchanged until the replacement has passed staging tests.

The current application is TanStack Start + React + Vite. It uses:
- `@netlify/database` and `drizzle-orm/netlify-db` for persistence.
- `@netlify/identity` for account sessions.
- `@netlify/vite-plugin-tanstack-start` for the Netlify deployment integration.

Do not select the Next.js integration in Supabase. It does not match this repository.

## Supabase project values

Configure these as deployment/local environment variables only:

- `SUPABASE_URL`: Supabase Project URL.
- `SUPABASE_ANON_KEY`: Supabase publishable key (safe for browser use when RLS is correctly enabled).
- `SUPABASE_SERVICE_ROLE_KEY`: server-only; never expose to browser, commit, or chat.
- `DATABASE_URL`: Supabase Postgres connection string; server-only.

The publishable key is not a substitute for Row Level Security. Enable and test RLS for every table before allowing client access. Prefer server-side Drizzle access for privileged marketplace operations; never send the service-role key to the client.

## Current branch progress

- Added `supabase/migrations/0001_initial_schema.sql` for the existing Drizzle marketplace tables, including seller applications, products, settings, complaints, orders, seller order statuses, commission entries, and payouts.
- Enabled Row Level Security on those tables without adding public policies. Keep privileged database access server-side.
- Pointed Drizzle migration output to `supabase/migrations`.
- Runtime database and identity adapters are intentionally still Netlify-backed. The runtime driver change is deferred until the dependency lockfile and Auth/session replacement can be updated and tested together; do not deploy this branch as a working Supabase app yet.

## Migration sequence

1. Keep the current Netlify production site and database untouched.
2. Create a dedicated staging branch and staging deployment.
3. Back up/export the existing Netlify database before any schema or data migration.
4. Recreate the existing Drizzle schema in Supabase Postgres and apply reviewed SQL migrations.
5. Copy and verify existing records, preserving IDs, order references, timestamps, commission ledger entries, complaint references, and seller ownership.
6. Replace the Netlify database adapter with a PostgreSQL driver for Drizzle.
7. Replace Netlify Identity with Supabase Auth using server-managed cookie sessions. Rebuild owner/admin/seller authorization from verified server-side identities and database roles; do not trust client-supplied role metadata.
8. Replace Netlify-specific Vite/deployment integration with a Vercel-compatible TanStack Start deployment setup.
9. Replace Netlify Image CDN usage with a portable image host or Supabase Storage and verify existing product image URLs.
10. Run build, typecheck, unit tests, and end-to-end staging tests.

## Features that must remain covered

- Public catalogue, search/filter, cart, and WhatsApp ordering.
- Customer signup, login, recovery, order history, and order tracking.
- Seller applications, admin approval, seller-owned product management, and seller fulfilment.
- Customer complaints with reference/tracking.
- COD and server-verified Razorpay flow; live payments remain disabled until explicitly approved.
- 5% commission ledger and manual payout requests.
- Commission-tax preview remains staging-only pending qualified GST/CA review.
- Multilingual interface, shipping-provider integration, and returns/refunds must be tracked as launch requirements; do not claim they are complete until implemented and tested.

## Launch gates

Do not switch production DNS, remove Netlify, delete the old database, or enable live Razorpay until:
- a restorable backup exists;
- all migrated row counts and key relationships reconcile;
- RLS and server authorization tests pass;
- customer, seller, and admin journeys pass in staging;
- COD and Razorpay test-mode success/failure cases pass;
- image loading, complaint tracking, and order tracking pass;
- the owner explicitly approves the production cutover.
