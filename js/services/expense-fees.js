/** Extra fee inputs with percent / Rupiah modes. Shared by manual and OCR review. */
import { parseIDR, rateAmount } from "../utils/money.js";

export const FEE_FIELDS = [
  { key: "tax", label: "Pajak" },
  { key: "service", label: "Ongkir / layanan" },
  { key: "discount", label: "Diskon" },
  { key: "tip", label: "Tip" },
  { key: "other", label: "Biaya lainnya" },
];

function parsePercent(value) {
  const number = Number(String(value ?? "").replace(",", ".").replace(/[^\d.]/g, ""));
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.min(100, number);
}

function initialValue(adjustments, key) {
  const saved = adjustments?.feeInputs?.[key];
  if (saved && ["percent", "amount"].includes(saved.mode)) {
    return { mode: saved.mode, value: String(saved.value ?? "") };
  }
  if ((key === "tax" || key === "service") && Number(adjustments?.[`${key}Rate`] ?? 0) > 0) {
    return { mode: "percent", value: String(adjustments[`${key}Rate`]) };
  }
  const amount = Number(adjustments?.[`${key}Amount`] ?? 0);
  return { mode: "amount", value: amount > 0 ? String(amount) : "" };
}

export function readFeeState(root = document) {
  const inputs = {};
  for (const { key } of FEE_FIELDS) {
    const mode = root.querySelector(`[data-fee-mode="${key}"]`)?.value === "percent" ? "percent" : "amount";
    const raw = root.querySelector(`[data-fee-input="${key}"]`)?.value ?? "";
    inputs[key] = { mode, raw };
  }
  return inputs;
}

export function resolveFeeState(inputs, subtotal) {
  const feeInputs = {};
  const adjustments = {
    taxRate: 0,
    taxAmount: 0,
    serviceRate: 0,
    serviceAmount: 0,
    deliveryAmount: 0,
    tipAmount: 0,
    otherAmount: 0,
    discountAmount: 0,
  };
  const errors = [];
  for (const { key, label } of FEE_FIELDS) {
    const input = inputs[key] ?? { mode: "amount", raw: "" };
    let value = 0;
    let amount = 0;
    if (input.mode === "percent") {
      value = parsePercent(input.raw);
      amount = rateAmount(subtotal, value);
      if (key === "tax") adjustments.taxRate = value;
      if (key === "service") adjustments.serviceRate = value;
    } else {
      try {
        value = parseIDR(input.raw);
      } catch (error) {
        errors.push(`${label}: ${error.message}`);
        value = 0;
      }
      amount = value;
    }
    feeInputs[key] = { mode: input.mode, value, amount };
    if (key === "discount") adjustments.discountAmount = amount;
    else if (key === "tax") adjustments.taxAmount = amount;
    else if (key === "service") adjustments.serviceAmount = amount;
    else if (key === "tip") adjustments.tipAmount = amount;
    else if (key === "other") adjustments.otherAmount = amount;
  }
  return { feeInputs, adjustments, errors };
}

export function syncFeeResults(root, subtotal) {
  const inputs = readFeeState(root);
  const resolved = resolveFeeState(inputs, subtotal);
  for (const { key } of FEE_FIELDS) {
    const node = root.querySelector(`[data-fee-result="${key}"]`);
    if (!node) continue;
    const amount = resolved.feeInputs[key]?.amount ?? 0;
    node.dataset.effectiveAmount = String(amount);
    const prefix = key === "discount" && amount > 0 ? "−" : "";
    node.textContent = `${prefix}${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount)}`;
  }
  return resolved;
}

export function initFeeInputs(root, adjustments, subtotal, onInput) {
  for (const { key } of FEE_FIELDS) {
    const modeSelect = root.querySelector(`[data-fee-mode="${key}"]`);
    const input = root.querySelector(`[data-fee-input="${key}"]`);
    if (!modeSelect || !input) continue;
    const initial = initialValue(adjustments, key);
    modeSelect.value = initial.mode;
    input.value = initial.value;
    input.inputMode = initial.mode === "percent" ? "decimal" : "numeric";
    input.placeholder = initial.mode === "percent" ? "0%" : "Rp 0";
  }

  syncFeeResults(root, subtotal);

  root.querySelectorAll("[data-fee-mode]").forEach((select) => {
    select.addEventListener("change", () => {
      const key = select.dataset.feeMode;
      const input = root.querySelector(`[data-fee-input="${key}"]`);
      const result = root.querySelector(`[data-fee-result="${key}"]`);
      const effective = Number(result?.dataset.effectiveAmount ?? 0);
      if (input) {
        if (select.value === "percent") {
          input.value = subtotal > 0 ? String(Math.round((effective / subtotal) * 10000) / 100) : "";
          input.inputMode = "decimal";
          input.placeholder = "0%";
        } else {
          input.value = String(effective || "");
          input.inputMode = "numeric";
          input.placeholder = "Rp 0";
        }
      }
      syncFeeResults(root, subtotal);
      onInput?.();
    });
  });

  root.querySelectorAll("[data-fee-input]").forEach((input) => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/[^\d.,%]/g, "");
      syncFeeResults(root, subtotal);
      onInput?.();
    });
  });

  return {
    read: (nextSubtotal = subtotal) => resolveFeeState(readFeeState(root), nextSubtotal),
    refresh: (nextSubtotal) => syncFeeResults(root, nextSubtotal),
  };
}
