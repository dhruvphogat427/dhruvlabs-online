// POST { payment_id } -> a fresh 2-minute download link for that purchase's PDF.
const { PRODUCTS, send, onlyPost, bodyOf, db, signedDownloadUrl } = require("./_lib");

module.exports = async (req, res) => {
  if (!onlyPost(req, res)) return;
  try {
    const paymentId = String(bodyOf(req).payment_id || "");
    if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) return send(res, 400, { error: "Bad download request" });

    const rows = await db("/pdf_purchases?select=product_slug&payment_id=eq." + paymentId + "&limit=1");
    const product = rows && rows[0] && PRODUCTS[rows[0].product_slug];
    if (!product) return send(res, 404, { error: "We could not find this purchase." });

    send(res, 200, { url: await signedDownloadUrl(product) });
  } catch (e) {
    console.error("download", e);
    send(res, 500, { error: "Could not make the download link. Please try again." });
  }
};
