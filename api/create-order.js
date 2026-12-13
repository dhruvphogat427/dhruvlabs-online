// POST { slug } -> creates a Razorpay order for one sellable item (a star PDF or the 25-PDF bundle).
// The price comes from how many sales the item already has (see _products.js), never from the browser.
const { SELLABLE, env, send, onlyPost, bodyOf, razorpay, currentPrice } = require("./_lib");

module.exports = async (req, res) => {
  if (!onlyPost(req, res)) return;
  try {
    const { slug } = bodyOf(req);
    const product = Object.prototype.hasOwnProperty.call(SELLABLE, slug) ? SELLABLE[slug] : null;
    if (!product) return send(res, 400, { error: "Unknown PDF" });

    const price = await currentPrice(slug);
    const order = await razorpay("/orders", {
      method: "POST",
      body: {
        amount: price,
        currency: "INR",
        receipt: ("pdf_" + Date.now()).slice(0, 40),
        notes: { slug },
      },
    });

    send(res, 200, {
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: env("RAZORPAY_KEY_ID"),
      title: product.title,
    });
  } catch (e) {
    console.error("create-order", e);
    send(res, 500, { error: "Could not start the payment. Please try again." });
  }
};
