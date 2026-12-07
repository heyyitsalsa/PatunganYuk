/**
 * PatunganYuk — money utilities.
 * All amounts are integer rupiah. No floats are persisted.
 */

const IDR = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function assertInteger(value, name = "value", { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new TypeError(`${name} harus bilangan bulat`);
  }
  if (value < min) throw new RangeError(`${name} minimal ${min}`);
  if (value > max) throw new RangeError(`${name} maksimal ${max}`);
  return value;
}

/** Accepts "1.234.567", "Rp 1.234.567", 1234567. Rejects negatives. */
export function parseIDR(input) {
  if (input === null || input === undefined || input === "") return 0;
  const raw = String(input).trim();
  if (raw.startsWith("-")) throw new RangeError("Nominal tidak boleh negatif");
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return 0;
  const value = Number(digits);
  if (!Number.isSafeInteger(value)) throw new RangeError("Nominal terlalu besar");
  return value;
}

export function formatIDR(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n)) throw new TypeError("Nominal harus bilangan bulat");
  const sign = n < 0 ? "-" : "";
  return `${sign}Rp${IDR.format(Math.abs(n))}`;
}

export function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

/**
 * Largest remainder allocation with exact integer arithmetic.
 * Returns `weights.length` integers whose sum is exactly `total`.
 */
export function allocateProportional(total, weights) {
  assertInteger(total, "total", { min: 0 });
  if (!Array.isArray(weights) || weights.length === 0) {
    throw new TypeError("weights harus array tidak kosong");
  }
  weights.forEach((weight, index) => assertInteger(weight, `weights[${index}]`, { min: 0 }));

  const count = weights.length;
  if (total === 0) return Array(count).fill(0);

  const sumWeights = weights.reduce((a, b) => a + b, 0);

  if (sumWeights === 0) {
    const base = Math.floor(total / count);
    const result = Array(count).fill(base);
    let remainder = total - base * count;
    for (let index = 0; remainder > 0; index = (index + 1) % count) {
      result[index] += 1;
      remainder -= 1;
    }
    return result;
  }

  const totalBig = BigInt(total);
  const sumBig = BigInt(sumWeights);
  const bases = [];
  const remainders = [];

  for (const weight of weights) {
    const numerator = totalBig * BigInt(weight);
    bases.push(Number(numerator / sumBig));
    remainders.push(numerator % sumBig);
  }

  let leftover = total - bases.reduce((a, b) => a + b, 0);
  const order = weights
    .map((weight, index) => ({ index, remainder: remainders[index], weight }))
    .sort((a, b) => {
      if (a.remainder !== b.remainder) return a.remainder > b.remainder ? -1 : 1;
      if (a.weight !== b.weight) return b.weight - a.weight;
      return a.index - b.index;
    });

  for (let k = 0; leftover > 0; k += 1) {
    bases[order[k % count].index] += 1;
    leftover -= 1;
  }

  return bases;
}

/** Allocates a possibly negative amount (e.g. discount) while preserving the exact sum. */
export function allocateSigned(total, weights) {
  assertInteger(total, "total", { min: Number.MIN_SAFE_INTEGER });
  if (total >= 0) return allocateProportional(total, weights);
  return allocateProportional(-total, weights).map((value) => -value);
}

export function rateAmount(base, rate) {
  assertInteger(base, "base", { min: 0 });
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate < 0) {
    throw new TypeError("rate harus angka >= 0");
  }
  return Math.round((base * rate) / 100);
}

function resolveAmount(explicitAmount, rate, base, label) {
  if (explicitAmount !== undefined && explicitAmount !== null) {
    return assertInteger(explicitAmount, label, { min: 0 });
  }
  return rateAmount(base, rate ?? 0);
}

/**
 * Computes subtotal, adjustments and total for an expense.
 * `adjustments` may use rate (percent) or explicit amount; explicit amount wins.
 */
export function computeTotals(items, adjustments = {}) {
  if (!Array.isArray(items)) throw new TypeError("items harus array");
  items.forEach((item, index) => {
    assertInteger(item.qty, `items[${index}].qty`, { min: 1 });
    assertInteger(item.unitPrice, `items[${index}].unitPrice`, { min: 0 });
  });

  const subtotal = items.reduce((total, item) => total + item.qty * item.unitPrice, 0);
  const tax = resolveAmount(adjustments.taxAmount, adjustments.taxRate, subtotal, "taxAmount");
  const service = resolveAmount(adjustments.serviceAmount, adjustments.serviceRate, subtotal, "serviceAmount");
  const delivery = resolveAmount(adjustments.deliveryAmount, adjustments.deliveryRate ?? 0, subtotal, "deliveryAmount");
  const tip = resolveAmount(adjustments.tipAmount, adjustments.tipRate ?? 0, subtotal, "tipAmount");
  const other = resolveAmount(adjustments.otherAmount, adjustments.otherRate ?? 0, subtotal, "otherAmount");
  const discount = resolveAmount(adjustments.discountAmount, adjustments.discountRate ?? 0, subtotal, "discountAmount");

  const beforeDiscount = subtotal + tax + service + delivery + tip + other;
  if (discount > beforeDiscount) {
    throw new RangeError("Diskon tidak boleh melebihi subtotal dan biaya tambahan");
  }
  const total = beforeDiscount - discount;

  return { subtotal, tax, service, delivery, tip, other, discount, total };
}
