// Run with: node --test tests/
const test = require("node:test");
const assert = require("node:assert");
const { PRODUCTS, SELLABLE, BUNDLE_SLUG, STAR_SLUG, ALL_PRICES, priceForSold, stepInfo } = require("../api/_products");
const { checkPayment } = require("../api/_lib");

test("price steps: 99 for sales 1-10, 149 for 11-20, 199 after", () => {
  assert.strictEqual(priceForSold(0), 9900);
  assert.strictEqual(priceForSold(9), 9900);
  assert.strictEqual(priceForSold(10), 14900);
  assert.strictEqual(priceForSold(19), 14900);
  assert.strictEqual(priceForSold(20), 19900);
  assert.strictEqual(priceForSold(5000), 19900);
});

test("stepInfo says how many sales are left at the price", () => {
  assert.deepStrictEqual(stepInfo(0), { price: 9900, left: 10, nextPrice: 14900 });
  assert.deepStrictEqual(stepInfo(9), { price: 9900, left: 1, nextPrice: 14900 });
  assert.deepStrictEqual(stepInfo(10), { price: 14900, left: 10, nextPrice: 19900 });
  assert.deepStrictEqual(stepInfo(20), { price: 19900, left: null, nextPrice: null });
});

test("for sale: the 2-PDF star pack and the 25-PDF bundle, nothing else", () => {
  assert.deepStrictEqual(Object.keys(SELLABLE).sort(), [BUNDLE_SLUG, STAR_SLUG].sort());
  assert.deepStrictEqual(SELLABLE[STAR_SLUG].items, ["01-star-earnings", "02-star-30-ideas"]);
  assert.ok(SELLABLE[STAR_SLUG].items.every((s) => PRODUCTS[s].star));
  assert.strictEqual(SELLABLE[BUNDLE_SLUG].items.length, 25);
  assert.ok(SELLABLE[BUNDLE_SLUG].items.every((s) => PRODUCTS[s] && !PRODUCTS[s].star));
  assert.strictEqual(Object.keys(PRODUCTS).length, 27);
});

const now = () => Math.floor(Date.now() / 1000);
const order = (over) => Object.assign({ id: "order_A", amount: 14900, currency: "INR", created_at: now(), notes: { slug: BUNDLE_SLUG } }, over);
const pay = (over) => Object.assign({ order_id: "order_A", amount: 14900, currency: "INR" }, over);

test("checkPayment accepts any step price when order and payment agree", () => {
  for (const amount of ALL_PRICES) assert.strictEqual(checkPayment(pay({ amount }), order({ amount })).slug, BUNDLE_SLUG);
});

test("checkPayment rejects a wrong or mismatched amount", () => {
  assert.throws(() => checkPayment(pay({ amount: 9900 }), order({ amount: 14900 })));
  assert.throws(() => checkPayment(pay({ amount: 100 }), order({ amount: 100 })));
});

test("checkPayment rejects an unknown item, another order, other currency, an old order", () => {
  assert.throws(() => checkPayment(pay(), order({ notes: { slug: "03-first-app-1-day" } })));
  assert.throws(() => checkPayment(pay(), order({ notes: { slug: "01-star-earnings" } }))); // stars are sold only as the pack
  assert.throws(() => checkPayment(pay({ order_id: "order_B" }), order()));
  assert.throws(() => checkPayment(pay({ currency: "USD" }), order()));
  assert.throws(() => checkPayment(pay(), order({ created_at: now() - 2 * 3600 })));
});
