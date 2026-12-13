// POST { phone } -> the PDFs bought with that phone number (the number typed in Razorpay checkout).
const { PRODUCTS, send, onlyPost, bodyOf, normalizePhone, db } = require("./_lib");

module.exports = async (req, res) => {
  if (!onlyPost(req, res)) return;
  try {
    const phone = normalizePhone(bodyOf(req).phone);
    if (!phone) return send(res, 400, { error: "Please type your 10-digit phone number." });

    const rows = await db(
      "/pdf_purchases?select=payment_id,product_slug,created_at&phone=eq." + phone + "&order=created_at.desc"
    );

    const seen = new Set();
    const items = [];
    for (const r of rows || []) {
      if (seen.has(r.product_slug) || !PRODUCTS[r.product_slug]) continue;
      seen.add(r.product_slug);
      items.push({ payment_id: r.payment_id, slug: r.product_slug, title: PRODUCTS[r.product_slug].title });
    }
    send(res, 200, { items });
  } catch (e) {
    console.error("my-pdfs", e);
    send(res, 500, { error: "Something went wrong. Please try again." });
  }
};
