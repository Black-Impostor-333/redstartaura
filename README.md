# AURA

AURA is a single-house fragrance shop. Ten millilitre eaux de parfum, priced in rupees, made to be remembered.

The shop lists these fragrances:

| Fragrance | 10 ml | Status |
| --- | --- | --- |
| AURA BLOOM, Classic Edition | ₹99 | Confirmed, listed |
| AURA ZEST, Classic Edition | ₹119 | Confirmed, listed |
| AURA STILL, Classic Edition | ₹169 | Confirmed, listed |
| AURA MYSTIQUE | ₹199 | Confirmed, listed |
| AURA EXOMYST | ₹199 | Confirmed, listed |
| AURA OCEAN MIST | ₹229 | Confirmed, listed |

Through 10 January 2027, every evening from 7 to 10 pm India time, the shop shows evening prices: Zest ₹99 (save ₹20), Still ₹159 (save ₹10), Mystique and Exomyst ₹179 (save ₹20), Ocean Mist ₹199 (save ₹30). Bloom stays ₹99. Outside those hours, and after 10 January 2027, the regular prices apply. Select three and save ₹30, or select six and save ₹60 — those offers stay on.

Midnight, Zest Cool, Zester, Still Exocool, Zest Ice, Ylang Mystique, Herbal Noir, Zest Enhanced, and Ocean Mist Enhanced can appear as Coming Soon. AURA STILL FRESH, AURA LUXE, and AURA STILL DARK stay unlisted at a **placeholder** of ₹150 until priced and safety-checked. Buyable bottles need **Listed** and **Safety-checked** on, with **Coming soon** off.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev -- -p 43123
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123).

No Firebase, Razorpay, or Delhivery keys are required. Without them the shop runs in **preview**:

- Catalogue, orders, messages, stock, and accounts live in `.data/store.json` when that directory is writable. On a read-only host such as Vercel, the same preview store uses `/tmp/aura-preview-store.json`, then memory if `/tmp` cannot be written either. The shop and checkout still respond. Preview orders on Vercel last only as long as that server instance.
- Sign in at `/account` with `admin@aura.test` / `aura-preview` to open `/admin`.
- Checkout records a paid order and a preview airway bill. No money moves.
- Any other email and a password of 8 or more characters creates a customer account.
- Pincodes are checked by a preview courier. `111111`, `999999`, and `123456` are treated as unserviceable. Shipping is calculated at checkout from that quote.
- Quantity offers stay on and apply automatically: select three bottles and save ₹30, or select six and save ₹60. The better offer applies once.
- Codes: `REMEMBERED` (10%) and `ATELIER` (₹30 off orders of ₹249 or more).
- REMEMBERED can be used once per customer on any order. After that, it gives 10% off every 3rd bottle of STILL.

`npm run build` and `npm run seed` also work with an empty `.env.local`.

## Pages

Home, shop (filter by scent family), product, our story, contact, bag, checkout, order confirmation, tracking, account, FAQ, privacy, terms, shipping and returns, and the atelier at `/admin`.

The header has a Language control. Visitors can read the shop in English, Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, or Urdu. The choice is remembered in the browser. Brand and fragrance names such as AURA, Zest, Bloom, and Still stay in their original spelling. The atelier stays in English.

Photographs live in `public/products/`. Replace a file, or upload another from the fragrance editor. The image field on each product is the path the shop renders.

## Environment

See `.env.example`. Preview keeps working until **both** the Firebase web config and `FIREBASE_SERVICE_ACCOUNT_JSON` are set. Razorpay and Delhivery switch on independently when their own keys are present.

| Service | What turns it on |
| --- | --- |
| Firebase Auth, Firestore, Storage | Web config **and** service account JSON |
| Razorpay | `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Checkout sends the buyer to a Razorpay Payment Link. |
| Delhivery | `DELHIVERY_API_TOKEN`. Pickup name and pincode default to the registered warehouse. |
| Meta Pixel | Optional `NEXT_PUBLIC_META_PIXEL_ID`. If unset, the shop uses pixel `1623296322876492`. PageView, AddToCart, InitiateCheckout, and Purchase (paid Razorpay orders) fire in the browser. |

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

## Delhivery

1. Use the Delhivery One B2C live API. Put the token in `DELHIVERY_API_TOKEN`. It is sent as `Authorization: Token <token>` and is never written into the source.
2. `DELHIVERY_PICKUP_LOCATION` must be the registered warehouse name (`REDSTART AURA B2C`). `DELHIVERY_PICKUP_PINCODE` is `201002`. `DELHIVERY_BASE_URL` defaults to `https://track.delhivery.com`.
3. Checkout checks the pincode, then quotes surface prepaid charges and rounds the total up to the next rupee. That quote is calculated again on the server when the payment link is created. If the rate call fails, checkout uses the ₹49 fallback. An unserviceable pincode blocks payment.
4. After payment, the server manifests the shipment and stores the waybill. Tracking is `https://www.delhivery.com/track/package/<waybill>`. The atelier can retry a failed booking. Payment is still accepted if Delhivery is briefly down; the order stays in processing with Delhivery's error on the shipment.

Weight is the same parcel weight as before: at least 0.5 kg, then 0.1 kg for each extra bottle, sent to Delhivery in grams.

## Seed

```bash
npm run seed
```

With Firebase configured, this writes products, packaging stock, discount codes, and homepage copy. It does not delete orders. Add `--fresh` only for the local file store, to clear orders and accounts as well.

Without Firebase, the same command resets `.data/store.json` catalogue fields and keeps orders unless you pass `--fresh`.

Confirmed prices are in `lib/catalog.ts`. Placeholder prices are flagged `priceIsPlaceholder` and show a note in the atelier.

## Vercel

Import the repository as a Next.js project. No `vercel.json` is required. The framework preset builds with `next build`.

No environment variables are required for a preview deployment. The site, bag, and checkout run without Firebase, Razorpay, or Delhivery. Add variables only when you connect a service. `NEXT_PUBLIC_*` values are exposed to the browser. Never put the Razorpay secret, the Delhivery token, or the service account in a `NEXT_PUBLIC_` name.

| When you connect it | Variables |
| --- | --- |
| Public URL | `NEXT_PUBLIC_SITE_URL` |
| Atelier allowlist | `ADMIN_EMAILS`, `NEXT_PUBLIC_ADMIN_EMAILS` |
| Preview session | `AUTH_SECRET`, `ADMIN_PREVIEW_PASSWORD` |
| Firebase | `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON` |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`. Optional: `RAZORPAY_WEBHOOK_SECRET` for `payment_link.paid`. |
| Delhivery | `DELHIVERY_API_TOKEN`, `DELHIVERY_PICKUP_LOCATION`, `DELHIVERY_PICKUP_PINCODE`. Optional: `DELHIVERY_BASE_URL`. |

Set `NEXT_PUBLIC_SITE_URL` to the deployment URL, then to the real domain when you have one. Connect Firebase before taking real orders. Until then, preview data on Vercel is stored in `/tmp` or memory and does not survive a new instance. Uploaded product photos also need Firebase Storage; paste an image URL if the host filesystem is read-only.

## Still to configure

- A Firebase project (Auth, Firestore, Storage, service account, deployed rules).
- A Razorpay account, in test mode first.
- A Delhivery One B2C token and the registered warehouse `REDSTART AURA B2C`.
- The domain, then `NEXT_PUBLIC_SITE_URL` and the Firebase authorized domain.
- The founder's real admin email in `ADMIN_EMAILS` and in the rules allowlist, or an admin custom claim.
- Confirmed prices for Still Fresh and Luxe before they are listed. Still Dark stays off the shop until it is safety-checked.
