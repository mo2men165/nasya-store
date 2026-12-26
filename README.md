# Nasya store

Bilingual (Arabic/English) fashion store with an admin dashboard. Next.js App Router, TypeScript, MongoDB (Mongoose), Tailwind. Cash on delivery only.

"Nasya", the products, prices, reviews and orders are placeholders. Photos are hotlinked from Unsplash.

## Run it

Needs Node 22+. No MongoDB install: `npm run db` downloads one and keeps its data in `.data/`.

1. `npm install`
2. Copy `.env.example` to `.env.local`, then fill in `AUTH_SECRET` (`openssl rand -base64 32`) and `ADMIN_PASSWORD`
3. `npm run db` and leave it running
4. In a second terminal: `npm run seed`, then `npm run dev`

Store: http://localhost:3000. Dashboard: http://localhost:3000/admin

`npm run seed -- --reset` wipes everything, orders included, and restores the demo data.

## Where things are

| Change | File |
| --- | --- |
| Name, email | `src/lib/brand.ts` |
| Colours, buttons, the street-sign style | `src/app/globals.css` |
| All interface text, both languages | `src/lib/i18n.ts` |
| Delivery fees, WhatsApp number, announcements | Dashboard > Settings |
| Home page photos | `src/app/[lang]/page.tsx` |
| Policies and FAQ (draft wording) | `src/app/[lang]/info/[page]/page.tsx` |

Prices, stock and discounts are worked out on the server in `src/lib/quote.ts`. `src/actions/shop.ts` places orders in a MongoDB transaction, so the database must be a replica set (Atlas always is).

## Deployment

Hosted on Vercel; every push to `main` deploys. It needs `MONGODB_URI` (from the MongoDB Atlas integration) and `AUTH_SECRET`.

While `SEED_DEMO=1` is set, each build fills an empty database with the demo data and creates the admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. A database that already has products is left alone. **Remove `SEED_DEMO` before launch**, then delete the demo content.

Uploaded photos are stored in MongoDB; move them to object storage if the catalogue grows past a few hundred.
