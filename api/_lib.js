// Shared helpers for the PDF store. Files starting with "_" are not exposed as routes on Vercel.
// No npm packages: Razorpay and Supabase are called over their REST APIs with fetch.

const crypto = require("crypto");
const { PRODUCTS, SELLABLE, ALL_PRICES, priceForSold } = require("./_products");

function env(name) {
  const v = process.env[name];
  if (!v) throw new Error("Missing env variable " + name);
  return v;
}

function send(res, status, body, cacheControl) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", cacheControl || "no-store");
  res.end(JSON.stringify(body));
}

function onlyPost(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    send(res, 405, { error: "Method not allowed" });
    return false;
  }
  return true;
}

function bodyOf(req) {
  const b = req.body;
  if (b && typeof b === "object") return b;
  if (typeof b === "string") {
    try { return JSON.parse(b); } catch (e) { return {}; }
  }
  return {};
}

function safeEqualHex(a, b) {
  const A = Buffer.from(String(a), "utf8");
  const B = Buffer.from(String(b), "utf8");
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

function hmacHex(secret, data) {
  return crypto.createHmac("sha256", secret).update(data).digest("hex");
}

// Indian numbers: keep the last 10 digits, so "+91 98765 43210" and "9876543210" match.
function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
}

/* ---------------- Razorpay ---------------- */

async function razorpay(path, options) {
  const auth = Buffer.from(env("RAZORPAY_KEY_ID") + ":" + env("RAZORPAY_KEY_SECRET")).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1" + path, {
    method: (options && options.method) || "GET",
    headers: { Authorization: "Basic " + auth, "Content-Type": "application/json" },
    body: options && options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data && data.error && data.error.description) || "Razorpay error " + res.status;
    throw new Error(msg);
  }
  return data;
}

/* ---------------- Supabase (REST) ---------------- */

function supabaseHeaders(extra) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const h = { apikey: key, "Content-Type": "application/json" };
  // Legacy service_role keys are JWTs and also go in Authorization. New sb_secret_ keys only need apikey.
  if (key.startsWith("eyJ")) h.Authorization = "Bearer " + key;
  return Object.assign(h, extra || {});
}

function supabaseUrl() {
  return env("SUPABASE_URL").replace(/\/+$/, "");
}

function bucket() {
  return process.env.PDF_BUCKET || "pdfs";
}

async function db(path, options) {
  const res = await fetch(supabaseUrl() + "/rest/v1" + path, {
    method: (options && options.method) || "GET",
    headers: supabaseHeaders(options && options.headers),
    body: options && options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) throw new Error("Database error " + res.status + ": " + (await res.text()));
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// Short-lived download link for a private PDF. A new one is made on every click.
async function signedDownloadUrl(product) {
  const res = await fetch(
    supabaseUrl() + "/storage/v1/object/sign/" + bucket() + "/" + encodeURIComponent(product.file),
    { method: "POST", headers: supabaseHeaders(), body: JSON.stringify({ expiresIn: 120 }) }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.signedURL) throw new Error("Could not sign the file " + product.file);
  const name = "DhruvLabs - " + product.title.replace(/[^A-Za-z0-9 \-]/g, "").replace(/\s+/g, " ").trim() + ".pdf";
  return supabaseUrl() + "/storage/v1" + data.signedURL + "&download=" + encodeURIComponent(name);
}

/* ---------------- Purchases ---------------- */

// Test keys start with rzp_test_. Test sales are kept apart so they never use up the real price steps.
function isTestMode() {
  return env("RAZORPAY_KEY_ID").startsWith("rzp_test_");
}

// How many paid sales this item has (same mode: test sales count only in test mode, live only in live).
async function countSold(slug) {
  const res = await fetch(
    supabaseUrl() + "/rest/v1/pdf_purchases?select=id&product_slug=eq." + encodeURIComponent(slug) +
      "&is_test=eq." + isTestMode(),
    { headers: supabaseHeaders({ Prefer: "count=exact", Range: "0-0" }) }
  );
  if (!res.ok) throw new Error("Database error " + res.status + ": " + (await res.text()));
  const total = (res.headers.get("content-range") || "").split("/")[1];
  const n = parseInt(total, 10);
  if (!Number.isFinite(n)) throw new Error("Could not count sales for " + slug);
  return n;
}

// Price in paise for the next sale of this item.
async function currentPrice(slug) {
  return priceForSold(await countSold(slug));
}

// An order made at an early price can only be paid within this time, so nobody can stockpile cheap orders.
const ORDER_MAX_AGE_SECONDS = 60 * 60;

// Checks a payment against its order and our price steps. Returns the item for sale.
function checkPayment(payment, order) {
  const slug = order && order.notes && order.notes.slug;
  const product = SELLABLE[slug];
  if (!product) throw new Error("Unknown product on order " + (order && order.id));
  if (payment.order_id !== order.id) throw new Error("Payment does not belong to this order");
  // Our server made this order with its own Razorpay key, so order.amount is a price we chose.
  if (payment.currency !== "INR" || order.currency !== "INR" || payment.amount !== order.amount || !ALL_PRICES.includes(order.amount)) {
    throw new Error("Amount does not match an allowed price");
  }
  const age = Math.floor(Date.now() / 1000) - Number(order.created_at || 0);
  if (!(age >= -300 && age <= ORDER_MAX_AGE_SECONDS)) throw new Error("This payment window has expired. Please start again.");
  return { slug, product };
}

// Captures the payment if the Razorpay account is not set to auto-capture, so it is not auto-refunded.
async function captureIfNeeded(payment) {
  if (payment.status !== "authorized") return payment;
  return razorpay("/payments/" + payment.id + "/capture", {
    method: "POST",
    body: { amount: payment.amount, currency: payment.currency },
  });
}

// Saves a purchase only after checking it against Razorpay's own records.
// Safe to call twice for one payment (the page and the webhook both call it).
async function recordPurchase(payment, order) {
  const { slug, product } = checkPayment(payment, order);
  if (payment.status !== "captured") throw new Error("Payment is not captured yet (" + payment.status + ")");

  await db("/pdf_purchases?on_conflict=payment_id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: [{
      payment_id: payment.id,
      order_id: order.id,
      product_slug: slug,
      phone: normalizePhone(payment.contact),
      amount: payment.amount,
      is_test: isTestMode(),
    }],
  });
  return { slug, product, phone: normalizePhone(payment.contact) };
}

module.exports = {
  PRODUCTS, SELLABLE, env, send, onlyPost, bodyOf, safeEqualHex, hmacHex, normalizePhone,
  razorpay, db, signedDownloadUrl, countSold, currentPrice, checkPayment, captureIfNeeded, recordPurchase,
};
