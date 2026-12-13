// Razorpay webhook (events: payment.authorized, payment.captured, order.paid).
// Backup path: saves the purchase even if the buyer closes the page right after paying.
const { env, send, safeEqualHex, hmacHex, razorpay, checkPayment, captureIfNeeded, recordPurchase } = require("./_lib");

function readRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  let raw;
  try {
    raw = await readRaw(req); // read the exact bytes Razorpay signed; do not touch req.body
  } catch (e) {
    return send(res, 400, { error: "Bad body" });
  }

  const signature = req.headers["x-razorpay-signature"] || "";
  if (!safeEqualHex(hmacHex(env("RAZORPAY_WEBHOOK_SECRET"), raw), signature)) {
    return send(res, 400, { error: "Bad signature" });
  }

  try {
    const event = JSON.parse(raw);
    const wanted = ["order.paid", "payment.captured", "payment.authorized"];
    if (!wanted.includes(event.event)) return send(res, 200, { ignored: true });

    const p = event.payload && event.payload.payment && event.payload.payment.entity;
    if (!p || !p.id || !p.order_id) return send(res, 200, { ignored: true });

    // Re-read both from Razorpay instead of trusting the event body.
    let payment = await razorpay("/payments/" + p.id);
    const order = await razorpay("/orders/" + p.order_id);
    if (!order.notes || !order.notes.slug) return send(res, 200, { ignored: true }); // not a PDF order

    // Buyer closed the page before we captured: check, then capture so the money is not auto-refunded.
    checkPayment(payment, order);
    payment = await captureIfNeeded(payment);

    await recordPurchase(payment, order);
    send(res, 200, { ok: true });
  } catch (e) {
    console.error("razorpay-webhook", e);
    send(res, 500, { error: "Webhook failed" }); // Razorpay retries on non-2xx
  }
};
