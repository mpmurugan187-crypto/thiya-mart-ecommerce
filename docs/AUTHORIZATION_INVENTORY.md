# THIYA MART — Authentication and authorization inventory

Branch: `supabase-migration-prep`

This is a code-review note, not an implementation claim. It records the existing authorization boundaries that must be preserved when replacing Netlify Identity with Supabase Auth. No runtime code is changed by this document.

## Existing identity dependencies

### Direct Netlify Identity usage
- `src/routes/account.tsx` imports `handleAuthCallback`, `login`, `logout`, `requestPasswordRecovery`, `signup`, and `updateUser` from `@netlify/identity`.
- `src/lib/store.functions.ts` imports server-side `getUser()` from `@netlify/identity`.
- `adminIdentity()` also reads `globalThis.Netlify?.context?.user?.id` and compares it with the hard-coded owner ID `6b2f6af2b7db06332dda2bbc`.

### Server functions that depend on identity or role
- `adminIdentity()` / `requireAdmin()`: owner/admin authorization.
- `requireApprovedSeller()`: requires a signed-in user with an email matching an approved seller application.
- `getSellerDashboard()`: distinguishes guest, pending, and approved seller.
- `placeCashOnDeliveryOrder()` and `createRazorpayOrder()`: attach the current identity ID to `orders.customerId` when signed in.
- Customer account order retrieval (the `getCustomerAccountOrders` server function): must only return orders belonging to the verified signed-in customer.
- Admin-only operations include product management, seller application review, complaint listing, and complaint status updates.
- Seller-only operations include seller order status updates, seller order listing, and seller-owned product create/edit/delete.

Before changing the auth provider, search the entire repository again for `getUser`, `@netlify/identity`, `Netlify.context`, and any role checks. This inventory is based on the inspected server-function and account-route files and is not a substitute for that final repository-wide scan.

## Verified framework integration pattern

The pinned app uses TanStack Start 1.169.4. The current official Supabase TanStack Start quickstart documents the compatible cookie-session pattern:
- Browser client: `createBrowserClient` from `@supabase/ssr`.
- Server client: `createServerClient` from `@supabase/ssr`.
- Request cookie access: `getCookies()` from `@tanstack/react-start/server`.
- Cookie writes: `setCookie()`; response headers: `setResponseHeader()`.
- Server functions must create the server client inside the active request, then validate the session with Supabase Auth.

Reference: https://supabase.com/docs/guides/getting-started/quickstarts/tanstack

The repository does not yet have `@supabase/ssr` or `@supabase/supabase-js` in `package.json` or `pnpm-lock.yaml`. Add them using pnpm and commit the generated lockfile; do not hand-edit dependency resolution data. The official quickstart is a starting integration pattern, not proof that this marketplace's full authorization migration is complete.

## Supabase Auth implementation requirements

1. Validate every session on the server using Supabase Auth's verified user lookup. Never authorize from a browser-provided user ID, email, role, or unverified JWT payload.
2. Use secure, HttpOnly, SameSite cookies with appropriate Secure and path settings. Keep refresh-token handling server-managed; do not put service-role credentials in browser code.
3. Create one server-only identity helper that returns a verified user ID and normalized email, then migrate every server function to that helper.
4. Store marketplace roles/ownership in trusted database records. Admin/owner privileges must not be granted from user-editable signup metadata. Define a deliberate owner bootstrap procedure that does not depend on the old Netlify context ID.
5. Seller authorization must continue to require an approved seller application linked to the verified account. Email matching alone should be reviewed for account-linking edge cases; a stable auth user ID column is preferable after a controlled migration.
6. Customer order history must filter by the verified auth user ID. Guest checkout orders must not become visible merely by guessing an order reference.
7. Public operations (seller application submission, complaint submission/status lookup, checkout) need rate limiting/abuse controls appropriate to their exposure.
8. Test signed-out, customer, pending seller, approved seller, admin, and owner roles, including attempts to forge another user's ID/email and access another seller's products/orders.
9. Test signup confirmation, login, logout, recovery email, password reset, expired sessions, refresh, and callback URLs on the actual TanStack Start server runtime.

## Known migration blockers

- The account page is currently coupled to Netlify Identity's browser API and callback/hash behavior.
- Authorization is distributed across server functions, not confined to the account page.
- The app's database adapter remains `@netlify/database`; Supabase Auth alone will not make the app deployable on Vercel.
- The current Vite config still installs the Netlify TanStack Start plugin.
- The current GitHub connector workflow cannot run dependency installation, typecheck, build, or browser end-to-end tests. Therefore a framework-specific cookie/session implementation must not be represented as tested until those checks run in a real checkout/staging environment.

## Safe next implementation order

1. Confirm the exact TanStack Start server request/response cookie APIs for the pinned installed versions.
2. Add Supabase Auth server/client dependencies and update `pnpm-lock.yaml` using the package manager; do not hand-edit the lockfile.
3. Implement and test the shared server-side session helper.
4. Migrate all identity-dependent server functions and account flows together.
5. Add role/ownership migration fields and tests before changing seller account linking.
6. Only then replace the database adapter and deployment integration in the isolated staging branch.

## Current status

This file documents the security review only. It does not claim Supabase Auth, the PostgreSQL runtime adapter, or Vercel deployment is implemented. Production `main` and the existing Netlify deployment must remain untouched until staging passes the launch gates in `SUPABASE_MIGRATION.md`.
