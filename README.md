# DhruvLabs — dhruvlabs.online

The official DhruvLabs studio website. Plain HTML/CSS/JS, no build step, no framework.

## Stack

Static HTML + CSS + a small vanilla-JS progressive-enhancement layer. No bundler, no
npm dependencies, nothing to build. Chosen because:

- Every route (`/`, `/trycut/privacypolicy`, `/trycut/termsofservice`) is a real
  file on disk, so direct navigation, refresh, and no-JS all work identically —
  important for the Google Play Privacy Policy URL requirement.
- Zero JS is required for the page to be usable; `main.js` only adds a sticky-nav
  shadow and scroll-reveal animation, both of which no-op safely if JS fails.
- Fastest possible Lighthouse baseline for a marketing/legal site.

## Structure

```
index.html                          Homepage
trycut/index.html                   TryCut AI product page
trycut/privacypolicy/index.html     TryCut AI Privacy Policy
trycut/termsofservice/index.html    TryCut AI Terms of Service
trycut/deleteaccount/index.html     TryCut AI account-deletion request page
facemap/index.html                  FaceMap product page
facemap/privacypolicy/index.html    FaceMap Privacy Policy
facemap/termsofservice/index.html   FaceMap Terms of Service
part107/index.html                  Part 107 Test Prep product page
part107/privacypolicy/index.html    Part 107 Test Prep Privacy Policy
part107/termsofservice/index.html   Part 107 Test Prep Terms of Service
baemate/index.html                  BaeMate product page
baemate/privacypolicy/index.html    BaeMate Privacy Policy
baemate/termsofservice/index.html   BaeMate Terms of Service
baemate/deleteaccount/index.html    BaeMate account-deletion page
rosmy/index.html                  Rosmy product page
rosmy/privacypolicy/index.html    Rosmy Privacy Policy
rosmy/termsofservice/index.html   Rosmy Terms of Service
rosmy/deleteaccount/index.html    Rosmy account-deletion page
404.html                            Not-found page (used by most static hosts automatically)
assets/css/style.css                Full design system + component styles
assets/js/main.js                   Progressive enhancement only
assets/images/                      TryCut AI logo (resized), FaceMap logo (SVG), favicon
robots.txt, sitemap.xml, site.webmanifest
netlify.toml                        Netlify-specific redirect/header config
```

### Adding a future product (e.g. `/futureapp/...`)

Create a new top-level folder (`/futureapp/`) with its own `index.html` files —
same pattern as `/trycut/`. No routing config changes needed on any static host.

## PDF store (`/pdfs/`)

Sells the PDF guides. Buyer pays by UPI or card in Razorpay, then gets Download buttons.

What is for sale: the **star pack** (the 2 star PDFs, one payment) and the **bundle of the other 25 PDFs**.
Price steps, counted separately for the star pack and for the bundle: sales 1-10 cost ₹99,
sales 11-20 cost ₹149, sales 21 and later cost ₹199. The server works the price out from the
number of paid sales. Test-mode sales are counted apart from live sales. Later they can type the phone number they paid with in
**Download again** and get their PDFs back. No emails, no accounts.

How it works:

```
pdfs/index.html            Store page (static HTML, generated from the PDF list)
assets/js/store.js         Buy + download buttons (talks to /api/*)
api/_products.js           The PDF list, what is for sale, and the price steps. The server trusts only this file.
api/create-order.js        Makes a Razorpay order for the star pack or the bundle, at today's price
api/prices.js              Today's price for each item (the page shows it)
api/verify-payment.js      Checks Razorpay's signature, re-reads the payment, saves the purchase
api/razorpay-webhook.js    Backup: saves the purchase even if the buyer closes the page
api/my-pdfs.js             Phone number -> bought PDFs
api/download.js            Purchase -> fresh 2-minute link to the private file
supabase/pdf-store.sql     Table + private bucket
scripts/upload-pdfs.mjs    Uploads the 27 PDFs to the private bucket
```

The `api/` folder runs as Vercel serverless functions (Node 18+, no npm packages).
It does not run on Netlify or GitHub Pages.

### One-time setup

1. **Supabase:** run `supabase/pdf-store.sql` in the SQL editor. Then upload the PDFs:
   `SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/upload-pdfs.mjs "/path/to/pdfs"`
2. **Vercel → Project → Settings → Environment Variables:**

   | Name | Where to find it |
   | --- | --- |
   | `RAZORPAY_KEY_ID` | Razorpay Dashboard → Account & Settings → API Keys |
   | `RAZORPAY_KEY_SECRET` | Same place (shown once when you make the key) |
   | `RAZORPAY_WEBHOOK_SECRET` | Any long random text. Use the same text in step 3. |
   | `SUPABASE_URL` | Supabase → Project Settings → API |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API keys (secret / service_role). Server only. |
   | `PDF_BUCKET` | Optional. Defaults to `pdfs`. |

3. **Razorpay webhook:** Dashboard → Webhooks → Add. URL
   `https://dhruvlabs.online/api/razorpay-webhook`, events `payment.authorized`,
   `payment.captured`, `order.paid`, secret = `RAZORPAY_WEBHOOK_SECRET`.
4. Test with Razorpay **test mode** keys first. Switch to live keys after Razorpay KYC is approved.

To change the price steps, edit `PRICE_STEPS` and `LAST_PRICE` in `api/_products.js`. To add a PDF, edit the same file and add a card in `pdfs/index.html`.
Tests for the price rule: `node --test tests/pricing.test.js`.

If you set the store up before price steps existed, run `supabase/pdf-store.sql` again. It is safe to repeat.

## Local preview

No server required — but some browsers restrict `fetch`/module features on
`file://`, so a tiny static server is the safer way to preview:

```bash
npx serve .
```

## Deployment

Any static host works (Netlify, Vercel, Cloudflare Pages, GitHub Pages, S3+CloudFront).
A `netlify.toml` is included for Netlify; on Vercel or Cloudflare Pages no config
file is needed at all — just point the host at this folder with **no build command**
and **publish directory `.`**.

Canonical host is the apex domain, `https://dhruvlabs.online` — see
`netlify.toml` for the `www` → apex redirect. If you deploy on a host without a
config-based redirect (e.g. GitHub Pages), configure that redirect at the DNS/host
level instead.

## Optional follow-ups (not launch blockers)

1. **OG/social share image**: no image-generation tooling was available in this
   environment, so there's no `og:image`. Text-only Open Graph/Twitter tags are in
   place; add a designed `og:image` (1200×630) later for richer link previews.
2. **TryCut AI logo asset**: resized copies (`trycut-logo-512.png`,
   `trycut-logo-192.png`) were generated from `TryCut LOGO.png` using Windows'
   built-in image APIs (no compression library was available). Re-export a
   properly compressed version if you have design tooling — the current 512px
   file is ~340KB.
