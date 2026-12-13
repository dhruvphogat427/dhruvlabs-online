// PDF catalog and price rule. Prices are in paise (9900 = ₹99). The server only trusts this file,
// never a price sent by the browser. `file` is the object name in the private Supabase bucket.
//
// What is for sale (SELLABLE):
//   - "stars-2": the 2 star PDFs, in one payment
//   - "bundle-25": the other 25 PDFs, in one payment
// Price steps, counted per sellable item (the star pack and the bundle have their own count):
//   sales 1-10 = ₹99, sales 11-20 = ₹149, sales 21 and later = ₹199.

const PRICE_STEPS = [
  { upTo: 10, price: 9900 },
  { upTo: 20, price: 14900 },
];
const LAST_PRICE = 19900;
const ALL_PRICES = PRICE_STEPS.map((s) => s.price).concat(LAST_PRICE);

// "sold" = how many paid sales this item already has. Returns the price for the next sale.
function priceForSold(sold) {
  for (const step of PRICE_STEPS) if (sold < step.upTo) return step.price;
  return LAST_PRICE;
}

// Next price after this one, and how many sales are left at the current price (null on the last step).
function stepInfo(sold) {
  for (let i = 0; i < PRICE_STEPS.length; i++) {
    if (sold < PRICE_STEPS[i].upTo) {
      const next = i + 1 < PRICE_STEPS.length ? PRICE_STEPS[i + 1].price : LAST_PRICE;
      return { price: PRICE_STEPS[i].price, left: PRICE_STEPS[i].upTo - sold, nextPrice: next };
    }
  }
  return { price: LAST_PRICE, left: null, nextPrice: null };
}

const PRODUCTS = {
  "01-star-earnings": { title: "How I made $64 in 28 days from my apps", file: "01-star-earnings.pdf", star: true },
  "02-star-30-ideas": { title: "30 ready app ideas for Play Store and App Store", file: "02-star-30-ideas.pdf", star: true },
  "03-first-app-1-day": { title: "Build your first app with Claude Code in 1 day", file: "03-first-app-1-day.pdf", star: false },
  "04-publish-play-store-india": { title: "Publish on Play Store from India", file: "04-publish-play-store-india.pdf", star: false },
  "05-publish-app-store-india": { title: "Publish on Apple App Store from India", file: "05-publish-app-store-india.pdf", star: false },
  "06-claude-code-setup": { title: "Claude Code setup for beginners", file: "06-claude-code-setup.pdf", star: false },
  "07-claude-code-prompts": { title: "Best Claude Code prompts for app building", file: "07-claude-code-prompts.pdf", star: false },
  "08-claude-code-skills-agents": { title: "Claude Code skills, agents and commands", file: "08-claude-code-skills-agents.pdf", star: false },
  "09-supabase": { title: "Supabase with Claude Code", file: "09-supabase.pdf", star: false },
  "10-add-ai": { title: "Add AI to your app", file: "10-add-ai.pdf", star: false },
  "11-fix-build-errors": { title: "Fix build errors with Claude", file: "11-fix-build-errors.pdf", star: false },
  "12-save-money-claude": { title: "Save money on Claude", file: "12-save-money-claude.pdf", star: false },
  "13-play-store-listing": { title: "Play Store listing that gets downloads", file: "13-play-store-listing.pdf", star: false },
  "14-app-store-listing": { title: "App Store listing that gets downloads", file: "14-app-store-listing.pdf", star: false },
  "15-apple-rejections": { title: "Why Apple rejects apps and how to fix it", file: "15-apple-rejections.pdf", star: false },
  "16-play-policy": { title: "Play Store policy problems and how to avoid a ban", file: "16-play-policy.pdf", star: false },
  "17-first-1000-downloads": { title: "Get your first 1000 downloads free", file: "17-first-1000-downloads.pdf", star: false },
  "18-report-clone-app": { title: "Report a clone app", file: "18-report-clone-app.pdf", star: false },
  "19-app-ideas-money": { title: "App ideas that make money", file: "19-app-ideas-money.pdf", star: false },
  "20-paywall-setup": { title: "Paywall setup", file: "20-paywall-setup.pdf", star: false },
  "21-take-payments-india": { title: "Take payments from India", file: "21-take-payments-india.pdf", star: false },
  "22-price-us-europe-india": { title: "Price for US and Europe users vs India users", file: "22-price-us-europe-india.pdf", star: false },
  "23-track-with-mixpanel": { title: "Track your app with Mixpanel", file: "23-track-with-mixpanel.pdf", star: false },
  "24-freelancing": { title: "Earn from freelancing with Claude Code", file: "24-freelancing.pdf", star: false },
  "25-chrome-extensions": { title: "Build Chrome extensions with Claude Code", file: "25-chrome-extensions.pdf", star: false },
  "26-build-in-public": { title: "Build in public on Instagram", file: "26-build-in-public.pdf", star: false },
  "27-30-day-plan": { title: "30-day plan: idea to live app on both stores", file: "27-30-day-plan.pdf", star: false },
};

const BUNDLE_SLUG = "bundle-25";
const BUNDLE_ITEMS = Object.keys(PRODUCTS).filter((slug) => !PRODUCTS[slug].star);

// Things a buyer can pay for. `items` = the PDFs they get (slugs in PRODUCTS).
const STAR_SLUG = "stars-2";
const STAR_ITEMS = Object.keys(PRODUCTS).filter((slug) => PRODUCTS[slug].star);

const SELLABLE = {};
SELLABLE[STAR_SLUG] = { title: "Both star PDFs (pack)", items: STAR_ITEMS };
SELLABLE[BUNDLE_SLUG] = { title: "All " + BUNDLE_ITEMS.length + " PDF guides (bundle)", items: BUNDLE_ITEMS };

module.exports = { PRODUCTS, SELLABLE, BUNDLE_SLUG, STAR_SLUG, ALL_PRICES, LAST_PRICE, priceForSold, stepInfo };
