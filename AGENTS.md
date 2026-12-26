# THIYA MART project guide

THIYA MART is a TanStack Start storefront with React 19 on Netlify. Vite generates the route tree from `src/routes/`. The Netlify adapter deploys the SSR app and Start server functions.

- `src/routes/index.tsx` renders the searchable, filterable storefront. Search text and category are URL parameters.
- `src/routes/cart.tsx` renders the basket and composes the WhatsApp checkout message in the browser.
- `src/routes/admin.tsx` renders admin sign-in, store settings, and catalog editing.
- `src/lib/store.functions.ts` owns catalog queries, server-side validation and authorization for every admin write. Authorization accepts the verified Netlify project owner on a private deployment or a verified Netlify Identity user whose server-controlled roles include `admin`.
- `db/` contains the Netlify Database client and Drizzle schema. Use `pnpm exec drizzle-kit generate --name <schema_change>` for schema changes. Commit the migration generated under `netlify/database/migrations/`. Netlify applies migrations during deployment.
- `src/data/products.ts` defines the categories, sample catalog and INR formatter. The seed migration initializes the database. The sample data is also shown if the live catalog is unavailable. Live prices and store settings come from the database.
- `src/lib/cart.tsx` retains product IDs and quantities on the customer’s device. Customer names, phone numbers and addresses leave the page only when the customer opens WhatsApp checkout.
- `public/img/` contains shipped category and product imagery. `src/components/StoreImage.tsx` uses the Image CDN for local images and the original source as a fallback.

Keep prices in integer paise and format them at display time. Use TanStack Start server functions for backend work and validate inputs before writing. Keep browser APIs in handlers or effects. Use the components and responsive styles in `src/components/` and `src/styles.css` for storefront changes.
