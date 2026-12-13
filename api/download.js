// POST { payment_id, slug } -> a fresh 2-minute download link for one PDF of that purchase.
// A star PDF purchase has one PDF. The bundle has many: `slug` says which one.
const { PRODUCTS, SELLABLE, send, onlyPost, bodyOf, db, signedDownloadUrl } = require("./_lib");

module.exports = async (req, res) => {
  if (!onlyPost(req, res)) return;
  try {
    const b = bodyOf(req);
    const paymentId = String(b.payment_id || "");
    if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) return send(res, 400, { error: "Bad download request" });

    const rows = await db("/pdf_purchases?select=product_slug&payment_id=eq." + paymentId + "&limit=1");
    const bought = rows && rows[0] && Object.prototype.hasOwnProperty.call(SELLABLE, rows[0].product_slug)
      ? SELLABLE[rows[0].product_slug] : null;
    if (!bought) return send(res, 404, { error: "We could not find this purchase." });

    // Only a PDF that is part of what they paid for.
    const wanted = b.slug ? String(b.slug) : (bought.items.length === 1 ? bought.items[0] : "");
    if (!bought.items.includes(wanted)) return send(res, 404, { error: "That PDF is not part of this purchase." });

    send(res, 200, { url: await signedDownloadUrl(PRODUCTS[wanted]) });
  } catch (e) {
    console.error("download", e);
    send(res, 500, { error: "Could not make the download link. Please try again." });
  }
};
