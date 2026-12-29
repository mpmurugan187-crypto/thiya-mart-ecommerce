# THIYA MART

THIYA MART is a mobile-friendly grocery storefront for Tamil Nadu. Shoppers can search or filter the catalog, add products to their cart, and send their cart and delivery details to the store through WhatsApp. The sample catalog includes 12 products across six categories, priced in INR.

The app uses React and TanStack Start on Netlify, with Netlify Database and Drizzle for the catalog and store settings, and Netlify Identity for store administrator accounts. Product photography is served through Netlify Image CDN.

## Local development

Use Node.js 24 and pnpm. From the project root, run:

```sh
pnpm install
netlify dev --port 8889
```

In another terminal, apply the migrations to the local development database:

```sh
env -u NETLIFY_DB_URL netlify db migrations apply
```

Open `http://localhost:8889`. Netlify applies the checked-in schema and seed migrations automatically on deploy. Netlify team sign-in and deployed Identity flows need a deployed site.

## Manage the store

Open `/admin` to add or remove products, update prices, select categories, and change images. The project owner can use their Netlify session on the private project. Site Identity accounts assigned the `admin` role can sign in through the same page.

Save the store’s Indian WhatsApp number in **WhatsApp ordering** on the admin page to enable customer checkout. The button opens an order message in WhatsApp. The customer sends it there and the store confirms availability, delivery charges and the final total.


## Online payments (Razorpay)

The cart supports Razorpay Standard Checkout as well as Cash on Delivery. Online payment is deliberately disabled until the matching mode is explicitly enabled and the server environment has both credentials configured:

- `RAZORPAY_KEY_ID` — Razorpay Key ID (use a Test Mode key first).
- `RAZORPAY_KEY_SECRET` — Razorpay Key Secret. Keep this only in Netlify environment variables; never commit it or paste it into chat.

For local development or a separate staging site/database, copy `.env.example` to `.env` and fill in your own Razorpay Test Mode credentials. Set `THIYA_STAGING_MODE=true` only on the isolated test site/database. In Netlify, configure the server environment variables on that staging site and trigger a deploy. Do not use a production database for staging. A live key is refused in staging and a test key is refused outside staging. Live checkout is off by default. The browser receives only the Key ID. The server creates every Razorpay order using the database-calculated cart total, verifies the checkout HMAC signature, and checks Razorpay's payment API for a matching captured INR payment before marking the order paid.

Before accepting real payments, complete Razorpay account activation/KYC, test successful and failed payments in Test Mode, configure the live credentials only in the production Netlify server environment, set `THIYA_STAGING_MODE=false` and `THIYA_ENABLE_LIVE_PAYMENTS=true` only after approval to launch, and verify the deployed checkout. A payment that cannot be confirmed must not be treated as paid. Do not fulfil an order based only on the browser success screen.

## Current marketplace scope and launch checklist

Seller applications and admin review, seller-owned product management, seller order fulfilment status, customer accounts/order history, COD and Razorpay checkout flows, order tracking, and customer complaints/tracking are included in the current development branch. The following still require further implementation or operational setup before a full marketplace launch: shipping-provider integration and return/refund workflows, automated seller account provisioning, full multilingual UI translations, production payment credentials/webhook monitoring, and end-to-end testing against a deployed Netlify database/Identity site.

The development pull request is not a live deployment. Apply database migrations through the configured Netlify deployment workflow and verify Identity, database, payments and admin roles in a staging site before production.

## Commission and payout readiness

The 5% commission ledger and manual seller payout requests are implemented. The proposed monthly commission-tax allocation (18% preview rate, threshold ₹1,00,000, UTC month) is **staging only** until qualified GST review, seller terms approval, and further production accounting checks. Set `THIYA_COMMISSION_TAX_PREVIEW=true` only with `THIYA_STAGING_MODE=true` in an isolated staging database. Production entries continue to use the existing 5% commission with no added commission-tax deduction. This rule is a commercial allocation proposal, not a statement of GST exemption or liability. Do not process payouts for test data.

Before going live, run `pnpm build`, `pnpm typecheck`, and `pnpm test`, then verify catalog, signup/login, seller approval, seller ownership, complaint and order tracking, COD, test-mode Razorpay success/failure, and manual payout recording against the isolated staging database. Check the Netlify deployment log for successful migrations and SSR/server-function deployment. A successful CI build alone does not verify live Identity, database, or payments.
