// POST { slug } -> creates a Razorpay order for one PDF at the price in _products.js.
const { PRODUCTS, env, send, onlyPost, bodyOf, razorpay } = require("./_lib");

module.exports = async (req, res) => {
  if (!onlyPost(req, res)) return;
  try {
    const { slug } = bodyOf(req);
    const product = PRODUCTS[slug];
    if (!product) return send(res, 400, { error: "Unknown PDF" });

    const order = await razorpay("/orders", {
      method: "POST",
      body: {
        amount: product.price,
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
