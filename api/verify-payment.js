// POST { razorpay_order_id, razorpay_payment_id, razorpay_signature }
// Checks Razorpay's signature, then re-reads the payment from Razorpay before unlocking the PDF.
const { PRODUCTS, env, send, onlyPost, bodyOf, safeEqualHex, hmacHex, razorpay, checkPayment, captureIfNeeded, recordPurchase } = require("./_lib");

module.exports = async (req, res) => {
  if (!onlyPost(req, res)) return;
  try {
    const b = bodyOf(req);
    const orderId = String(b.razorpay_order_id || "");
    const paymentId = String(b.razorpay_payment_id || "");
    const signature = String(b.razorpay_signature || "");
    if (!/^order_[A-Za-z0-9]+$/.test(orderId) || !/^pay_[A-Za-z0-9]+$/.test(paymentId)) {
      return send(res, 400, { error: "Bad payment details" });
    }

    const expected = hmacHex(env("RAZORPAY_KEY_SECRET"), orderId + "|" + paymentId);
    if (!safeEqualHex(expected, signature)) return send(res, 400, { error: "Payment could not be verified" });

    let payment = await razorpay("/payments/" + paymentId);
    const order = await razorpay("/orders/" + orderId);

    checkPayment(payment, order); // right order, right amount, before we capture anything
    payment = await captureIfNeeded(payment);

    const { slug, product, phone } = await recordPurchase(payment, order);
    send(res, 200, {
      ok: true,
      payment_id: paymentId,
      slug,
      title: product.title,
      items: product.items.map((s) => ({ slug: s, title: PRODUCTS[s].title })),
      phone_hint: phone ? phone.slice(-4) : "",
    });
  } catch (e) {
    console.error("verify-payment", e);
    send(res, 500, {
      error: "Your payment went through but we could not open your PDF yet. Use 'Download again' with your phone number in a minute.",
    });
  }
};
