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
