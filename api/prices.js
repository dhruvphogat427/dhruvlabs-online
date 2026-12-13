// GET -> today's price for each thing on sale, so the page shows the right number.
// { prices: { "<slug>": { price, left, next_price, regular_price } } }  (amounts in paise; left = sales left at this price;
// regular_price = the price after the early sales, shown crossed out while the early price lasts)
const { SELLABLE, send, countSold } = require("./_lib");
const { stepInfo, LAST_PRICE } = require("./_products");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(res, 405, { error: "Method not allowed" });
  }
  try {
    const slugs = Object.keys(SELLABLE);
    const counts = await Promise.all(slugs.map(countSold));
    const prices = {};
    slugs.forEach((slug, i) => {
      const s = stepInfo(counts[i]);
      prices[slug] = { price: s.price, left: s.left, next_price: s.nextPrice, regular_price: LAST_PRICE };
    });
    // Short cache: fast page, and the number is at most about half a minute old.
    send(res, 200, { prices }, "public, s-maxage=20, stale-while-revalidate=40");
  } catch (e) {
    console.error("prices", e);
    send(res, 500, { error: "Could not load prices." });
  }
};
