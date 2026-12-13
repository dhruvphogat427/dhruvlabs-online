// PDF catalog. Prices are in paise (9900 = ₹99). The server only trusts this file,
// never a price sent by the browser. `file` is the object name in the private Supabase bucket.

const PRICE = 9900;

const PRODUCTS = {
  "01-star-earnings": { title: "How I made $64 in 28 days from my apps", price: PRICE, file: "01-star-earnings.pdf", star: true },
  "02-star-30-ideas": { title: "30 ready app ideas for Play Store and App Store", price: PRICE, file: "02-star-30-ideas.pdf", star: true },
  "03-first-app-1-day": { title: "Build your first app with Claude Code in 1 day", price: PRICE, file: "03-first-app-1-day.pdf", star: false },
  "04-publish-play-store-india": { title: "Publish on Play Store from India", price: PRICE, file: "04-publish-play-store-india.pdf", star: false },
  "05-publish-app-store-india": { title: "Publish on Apple App Store from India", price: PRICE, file: "05-publish-app-store-india.pdf", star: false },
  "06-claude-code-setup": { title: "Claude Code setup for beginners", price: PRICE, file: "06-claude-code-setup.pdf", star: false },
  "07-claude-code-prompts": { title: "Best Claude Code prompts for app building", price: PRICE, file: "07-claude-code-prompts.pdf", star: false },
  "08-claude-code-skills-agents": { title: "Claude Code skills, agents and commands", price: PRICE, file: "08-claude-code-skills-agents.pdf", star: false },
  "09-supabase": { title: "Supabase with Claude Code", price: PRICE, file: "09-supabase.pdf", star: false },
  "10-add-ai": { title: "Add AI to your app", price: PRICE, file: "10-add-ai.pdf", star: false },
  "11-fix-build-errors": { title: "Fix build errors with Claude", price: PRICE, file: "11-fix-build-errors.pdf", star: false },
  "12-save-money-claude": { title: "Save money on Claude", price: PRICE, file: "12-save-money-claude.pdf", star: false },
  "13-play-store-listing": { title: "Play Store listing that gets downloads", price: PRICE, file: "13-play-store-listing.pdf", star: false },
  "14-app-store-listing": { title: "App Store listing that gets downloads", price: PRICE, file: "14-app-store-listing.pdf", star: false },
  "15-apple-rejections": { title: "Why Apple rejects apps and how to fix it", price: PRICE, file: "15-apple-rejections.pdf", star: false },
  "16-play-policy": { title: "Play Store policy problems and how to avoid a ban", price: PRICE, file: "16-play-policy.pdf", star: false },
  "17-first-1000-downloads": { title: "Get your first 1000 downloads free", price: PRICE, file: "17-first-1000-downloads.pdf", star: false },
  "18-report-clone-app": { title: "Report a clone app", price: PRICE, file: "18-report-clone-app.pdf", star: false },
  "19-app-ideas-money": { title: "App ideas that make money", price: PRICE, file: "19-app-ideas-money.pdf", star: false },
  "20-paywall-setup": { title: "Paywall setup", price: PRICE, file: "20-paywall-setup.pdf", star: false },
  "21-take-payments-india": { title: "Take payments from India", price: PRICE, file: "21-take-payments-india.pdf", star: false },
  "22-price-us-europe-india": { title: "Price for US and Europe users vs India users", price: PRICE, file: "22-price-us-europe-india.pdf", star: false },
  "23-track-with-mixpanel": { title: "Track your app with Mixpanel", price: PRICE, file: "23-track-with-mixpanel.pdf", star: false },
  "24-freelancing": { title: "Earn from freelancing with Claude Code", price: PRICE, file: "24-freelancing.pdf", star: false },
  "25-chrome-extensions": { title: "Build Chrome extensions with Claude Code", price: PRICE, file: "25-chrome-extensions.pdf", star: false },
  "26-build-in-public": { title: "Build in public on Instagram", price: PRICE, file: "26-build-in-public.pdf", star: false },
  "27-30-day-plan": { title: "30-day plan: idea to live app on both stores", price: PRICE, file: "27-30-day-plan.pdf", star: false },
};

module.exports = { PRODUCTS };
