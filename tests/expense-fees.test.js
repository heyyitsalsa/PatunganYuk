import test from "node:test";
import assert from "node:assert/strict";
import { resolveFeeState } from "../js/services/expense-fees.js";

test("percent fees are computed from the item subtotal", () => {
  const result = resolveFeeState(
    {
      tax: { mode: "percent", raw: "10" },
      service: { mode: "amount", raw: "15000" },
      discount: { mode: "percent", raw: "5" },
      tip: { mode: "amount", raw: "" },
      other: { mode: "amount", raw: "" },
    },
    200_000,
  );
  assert.equal(result.adjustments.taxAmount, 20_000);
  assert.equal(result.adjustments.serviceAmount, 15_000);
  assert.equal(result.adjustments.discountAmount, 10_000);
  assert.equal(result.feeInputs.tax.mode, "percent");
  assert.equal(result.feeInputs.tax.value, 10);
});

test("Rupiah mode uses the entered nominal without double counting", () => {
  const result = resolveFeeState(
    {
      tax: { mode: "amount", raw: "15000" },
      service: { mode: "amount", raw: "" },
      discount: { mode: "amount", raw: "" },
      tip: { mode: "amount", raw: "5000" },
      other: { mode: "amount", raw: "" },
    },
    200_000,
  );
  assert.equal(result.adjustments.taxAmount, 15_000);
  assert.equal(result.adjustments.tipAmount, 5_000);
  assert.equal(result.adjustments.serviceAmount, 0);
});

test("negative Rupiah input is rejected", () => {
  const result = resolveFeeState(
    {
      tax: { mode: "amount", raw: "-5000" },
      service: { mode: "amount", raw: "" },
      discount: { mode: "amount", raw: "" },
      tip: { mode: "amount", raw: "" },
      other: { mode: "amount", raw: "" },
    },
    100_000,
  );
  assert.ok(result.errors.length > 0);
});
