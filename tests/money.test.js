import test from "node:test";
import assert from "node:assert/strict";
import {
  allocateProportional,
  allocateSigned,
  computeTotals,
  formatIDR,
  parseIDR,
  rateAmount,
  sum,
} from "../js/utils/money.js";

test("parseIDR accepts common formats and rejects negatives", () => {
  assert.equal(parseIDR("Rp 1.234.567"), 1234567);
  assert.equal(parseIDR("1234567"), 1234567);
  assert.equal(parseIDR(""), 0);
  assert.throws(() => parseIDR("-5000"), /negatif/);
});

test("formatIDR uses Indonesian separators", () => {
  assert.equal(formatIDR(1234567), "Rp1.234.567");
  assert.equal(formatIDR(-5000), "-Rp5.000");
  assert.throws(() => formatIDR(1.5), /bulat/);
});

test("rateAmount rounds once", () => {
  assert.equal(rateAmount(207000, 5), 10350);
  assert.equal(rateAmount(115000, 10), 11500);
});

test("allocateProportional sums exactly for equal weights", () => {
  assert.deepEqual(allocateProportional(100000, [1, 1, 1]), [33334, 33333, 33333]);
  assert.deepEqual(allocateProportional(1, [1, 1, 1]), [1, 0, 0]);
  assert.deepEqual(allocateProportional(0, [1, 2, 3]), [0, 0, 0]);
});

test("allocateProportional follows weights", () => {
  assert.deepEqual(allocateProportional(10000, [50000, 30000, 20000]), [5000, 3000, 2000]);
  assert.deepEqual(allocateProportional(25350, [67500, 67500, 0]), [12675, 12675, 0]);
});

test("allocateProportional falls back to equal for zero weights", () => {
  const result = allocateProportional(100, [0, 0, 0]);
  assert.deepEqual(result, [34, 33, 33]);
  assert.equal(sum(result), 100);
});

test("allocateSigned preserves negative totals", () => {
  const result = allocateSigned(-5000, [50000, 30000, 20000]);
  assert.deepEqual(result, [-2500, -1500, -1000]);
  assert.equal(sum(result), -5000);
});

test("allocateProportional fuzz keeps the invariant", () => {
  let seed = 7;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let run = 0; run < 500; run += 1) {
    const total = Math.floor(random() * 2_000_000);
    const count = 1 + Math.floor(random() * 8);
    const weights = Array.from({ length: count }, () => Math.floor(random() * 100));
    const parts = allocateProportional(total, weights);
    assert.equal(parts.length, count);
    assert.equal(sum(parts), total);
    assert.ok(parts.every((part) => Number.isInteger(part) && part >= 0));
  }
});

test("computeTotals handles rate, fixed fees and discount", () => {
  const items = [
    { qty: 2, unitPrice: 40000 },
    { qty: 2, unitPrice: 35000 },
    { qty: 4, unitPrice: 8000 },
    { qty: 1, unitPrice: 25000 },
  ];
  const totals = computeTotals(items, {
    serviceRate: 5,
    deliveryAmount: 15000,
    discountAmount: 10000,
  });
  assert.deepEqual(totals, {
    subtotal: 207000,
    tax: 0,
    service: 10350,
    delivery: 15000,
    tip: 0,
    other: 0,
    discount: 10000,
    total: 222350,
  });
});

test("explicit tax amount overrides rate", () => {
  const totals = computeTotals([{ qty: 1, unitPrice: 100000 }], {
    taxRate: 10,
    taxAmount: 7000,
  });
  assert.equal(totals.tax, 7000);
  assert.equal(totals.total, 107000);
});

test("discount cannot exceed the billable subtotal", () => {
  assert.throws(
    () => computeTotals([{ qty: 1, unitPrice: 10000 }], { discountAmount: 10001 }),
    /Diskon/,
  );
});
