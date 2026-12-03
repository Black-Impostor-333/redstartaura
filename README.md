# AURA

AURA is a single-house fragrance shop. Ten millilitre eaux de parfum, priced in rupees, made to be remembered.

The shop lists three fragrances:

| Fragrance | 10 ml | Status |
| --- | --- | --- |
| AURA ZEST | ₹99 | Confirmed, listed |
| AURA BLOOM | ₹99 | Confirmed, listed |
| AURA STILL | ₹149 | Confirmed, listed |

AURA STILL FRESH, AURA LUXE, and AURA STILL DARK are in the catalogue at a **placeholder** of ₹150 and stay unlisted. Turn one on from the atelier only after its price is confirmed and it is safety-checked. The shop shows a fragrance only when both **Listed** and **Safety-checked** are on.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev -- -p 43123
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123).

No Firebase, Razorpay, or Shiprocket keys are required. Without them the shop runs in **preview**:

- Catalogue, orders, messages, stock, and accounts live in `.data/store.json` when that directory is writable. On a read-only host such as Vercel, the same preview store uses `/tmp/aura-preview-store.json`, then memory if `/tmp` cannot be written either. The shop and checkout still respond. Preview orders on Vercel last only as long as that server instance.
- Sign in at `/account` with `admin@aura.test` / `aura-preview` to open `/admin`.
- Checkout records a paid order and a preview airway bill. No money moves.
- Any other email and a password of 8 or more characters creates a customer account.
- Pincodes are checked by a preview courier. `111111`, `999999`, and `123456` are treated as unserviceable. Shipping is calculated at checkout from that quote.
- Codes: `REMEMBERED` (10%) and `ATELIER` (₹30 off orders of ₹249 or more).

`npm run build` and `npm run seed` also work with an empty `.env.local`.

## Pages

Home, shop (filter by scent family), product, our story, contact, bag, checkout, order confirmation, tracking, account, FAQ, privacy, terms, shipping and returns, and the atelier at `/admin`.

Photographs live in `public/products/`. Replace a file, or upload another from the fragrance editor. The image field on each product is the path the shop renders.

## Environment

See `.env.example`. Preview keeps working until **both** the Firebase web config and `FIREBASE_SERVICE_ACCOUNT_JSON` are set. Razorpay and Shiprocket switch on independently when their own keys are present.

| Service | What turns it on |
| --- | --- |
| Firebase Auth, Firestore, Storage | Web config **and** service account JSON |
| Razorpay | `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Checkout sends the buyer to a Razorpay Payment Link. |
| Shiprocket | `SHIPROCKET_EMAIL` + `SHIPROCKET_PASSWORD`, or `SHIPROCKET_TOKEN` |

`AUTH_SECRET` signs the preview session cookie. Set a long random value before anyone else can reach the server. `ADMIN_PREVIEW_PASSWORD` is only for the preview account.

## Firebase

1. Create a Firebase project and a web app. Copy the config into `NEXT_PUBLIC_FIREBASE_*`.
2. Enable **Email/Password** under Authentication. Add `localhost` (no port, no `http://`) to Authorized domains, and later the production domain.
3. Create a Firestore database and a Storage bucket. The rules in this repo are written for Firestore in standard rules syntax.
4. Create a service account key and put the JSON on one line in `FIREBASE_SERVICE_ACCOUNT_JSON`.
5. Deploy rules and the email/password provider:

```bash
npx -y firebase-tools@latest deploy --only firestore,storage,auth
```

6. Seed the catalogue:

```bash
npm run seed
```

7. Give yourself the admin claim (the user must already exist in Authentication):

```bash
npm run seed -- --claim=you@example.com
```

Sign out and back in so the claim is on the token. Until then, an **email-verified** address that you add to `ADMIN_EMAILS` and to the allowlist in `firestore.rules` and `storage.rules` can also open the atelier. Replace `admin@aura.test` in both rules files before a public launch.

Customers can read and write only their own profile, and read only their own orders. Products are public to read. Orders are created by the server after Razorpay signs the payment, so a browser cannot mark an order paid. Inventory, discount codes, messages, and checkouts are admin-only.

I've set up prototype Security Rules to keep the data in Firestore safe. They are designed to be secure for a single-brand shop: public product reads, owner-only profiles and orders, and admin writes for catalogue, stock, codes, and fulfilment. However, you should review and verify them before broadly sharing your app. If you'd like, I can help you harden these rules.

## Razorpay

1. Create a Razorpay account and stay in **test mode**.
2. Copy the test Key Id and Key Secret into `.env.local`.
3. Use the test cards and UPI from Razorpay's dashboard. The checkout script verifies `order_id|payment_id` with HMAC SHA256 on the server before an order is stored.

## Shiprocket

1. Create a Shiprocket account and a pickup location. The location **name** must match `SHIPROCKET_PICKUP_LOCATION` (default `Primary`).
2. Set `SHIPROCKET_PICKUP_PINCODE` to that location's pincode.
3. In Settings → API, create an API user. Put that email and password in `SHIPROCKET_EMAIL` and `SHIPROCKET_PASSWORD`. Or paste a bearer token into `SHIPROCKET_TOKEN`.
4. On a paid order the server creates an adhoc order, asks for an airway bill, and stores the courier. Tracking reads `/courier/track/awb/{awb}` when the customer looks up the order. The atelier can book a shipment again if the first attempt failed. Payment is still accepted if Shiprocket is briefly down; the order stays in processing with the error on the shipment.

Weight sent to Shiprocket is at least 0.5 kg, which is the usual minimum billable weight for a 10 ml parcel.

## Seed

```bash
npm run seed
```

With Firebase configured, this writes products, packaging stock, discount codes, and homepage copy. It does not delete orders. Add `--fresh` only for the local file store, to clear orders and accounts as well.

Without Firebase, the same command resets `.data/store.json` catalogue fields and keeps orders unless you pass `--fresh`.

Confirmed prices are in `lib/catalog.ts`. Placeholder prices are flagged `priceIsPlaceholder` and show a note in the atelier.

## Vercel

Import the repository as a Next.js project. No `vercel.json` is required. The framework preset builds with `next build`.

No environment variables are required for a preview deployment. The site, bag, and checkout run without Firebase, Razorpay, or Shiprocket. Add variables only when you connect a service. `NEXT_PUBLIC_*` values are exposed to the browser. Never put the Razorpay secret, the Shiprocket password, or the service account in a `NEXT_PUBLIC_` name.

| When you connect it | Variables |
| --- | --- |
| Public URL | `NEXT_PUBLIC_SITE_URL` |
| Atelier allowlist | `ADMIN_EMAILS`, `NEXT_PUBLIC_ADMIN_EMAILS` |
| Preview session | `AUTH_SECRET`, `ADMIN_PREVIEW_PASSWORD` |
| Firebase | `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON` |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`. Optional: `RAZORPAY_WEBHOOK_SECRET` for `payment_link.paid`. |
| Shiprocket | `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD` or `SHIPROCKET_TOKEN`, plus `SHIPROCKET_PICKUP_LOCATION` and `SHIPROCKET_PICKUP_PINCODE` |

Set `NEXT_PUBLIC_SITE_URL` to the deployment URL, then to the real domain when you have one. Connect Firebase before taking real orders. Until then, preview data on Vercel is stored in `/tmp` or memory and does not survive a new instance. Uploaded product photos also need Firebase Storage; paste an image URL if the host filesystem is read-only.

## Still to configure

- A Firebase project (Auth, Firestore, Storage, service account, deployed rules).
- A Razorpay account, in test mode first.
- A Shiprocket account, pickup location, and API user.
- The domain, then `NEXT_PUBLIC_SITE_URL` and the Firebase authorized domain.
- The founder's real admin email in `ADMIN_EMAILS` and in the rules allowlist, or an admin custom claim.
- Confirmed prices for Still Fresh and Luxe before they are listed. Still Dark stays off the shop until it is safety-checked.
