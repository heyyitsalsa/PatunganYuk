/**
 * Shared controller for the "Biaya tambahan" fee rows (Rupiah manual vs Percent).
 */
import { formatIDR, parseIDR, rateAmount } from "../utils/money.js";

const FEE_KEYS = ["tax", "service", "discount", "tip", "other"];

function parsePercent(raw) {
  const cleaned = String(raw ?? "").trim().replace("%", "").replace(",", ".");
  if (!cleaned) return 0;
  if (cleaned.startsWith("-")) throw new RangeError("Persentase tidak boleh negatif");
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) throw new RangeError("Persentase tidak valid");
  return value;
}

export function createFeeEditor({ root = document, getSubtotal, onChange }) {
  const modes = Object.fromEntries(FEE_KEYS.map((key) => [key, "rp"]));

  function inputFor(key) {
    return root.querySelector(`#fee-${key}`);
  }

  function rowFor(key) {
    return root.querySelector(`[data-fee="${key}"]`);
  }

  function syncRowUi(key) {
    const row = rowFor(key);
    const input = inputFor(key);
    if (!row || !input) return;
    const isPercent = modes[key] === "percent";
    input.placeholder = isPercent ? "0%" : "Rp 0";
    input.inputMode = isPercent ? "decimal" : "numeric";
    row.querySelectorAll("[data-fee-mode]").forEach((btn) => {
      const active = btn.dataset.feeMode === modes[key];
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("is-active", active);
    });
  }

  function setMode(key, nextMode) {
    if (!FEE_KEYS.includes(key) || modes[key] === nextMode) return;
    const input = inputFor(key);
    const subtotal = Math.max(0, Number(getSubtotal?.() ?? 0));
    if (input) {
      if (nextMode === "percent") {
        let rpVal = 0;
        try {
          rpVal = parseIDR(input.value);
        } catch {
          rpVal = 0;
        }
        if (rpVal > 0 && subtotal > 0) {
          const pct = Math.round((rpVal / subtotal) * 10000) / 100;
          input.value = String(pct);
        } else {
          input.value = "";
        }
      } else {
        let pctVal = 0;
        try {
          pctVal = parsePercent(input.value);
        } catch {
          pctVal = 0;
        }
        if (pctVal > 0 && subtotal > 0) {
          input.value = String(rateAmount(subtotal, pctVal));
        } else {
          input.value = "";
        }
      }
    }
    modes[key] = nextMode;
    syncRowUi(key);
    onChange?.();
  }

  function readAdjustments() {
    const adjustments = {};
    for (const key of FEE_KEYS) {
      const input = inputFor(key);
      const raw = input?.value ?? "";
      if (modes[key] === "percent") {
        adjustments[`${key}Amount`] = null;
        adjustments[`${key}Rate`] = parsePercent(raw);
      } else {
        adjustments[`${key}Amount`] = parseIDR(raw);
        adjustments[`${key}Rate`] = 0;
      }
    }
    return adjustments;
  }

  function updatePreviews(totals) {
    for (const key of FEE_KEYS) {
      const preview = root.querySelector(`[data-fee-preview="${key}"]`);
      if (!preview) continue;
      if (modes[key] === "percent") {
        preview.hidden = false;
        preview.textContent = `= ${formatIDR(totals?.[key] ?? 0)}`;
      } else {
        preview.hidden = true;
        preview.textContent = "";
      }
    }
  }

  function load(adjustments = {}) {
    for (const key of FEE_KEYS) {
      const input = inputFor(key);
      if (!input) continue;
      const rate = Number(adjustments[`${key}Rate`] ?? 0);
      const amount = Number(adjustments[`${key}Amount`] ?? 0);
      if (rate > 0) {
        modes[key] = "percent";
        input.value = String(rate);
      } else {
        modes[key] = "rp";
        input.value = amount ? String(amount) : "";
      }
      syncRowUi(key);
    }
  }

  function bind() {
    for (const key of FEE_KEYS) {
      syncRowUi(key);
      const row = rowFor(key);
      row?.querySelectorAll("[data-fee-mode]").forEach((btn) => {
        btn.addEventListener("click", () => setMode(key, btn.dataset.feeMode));
      });
      inputFor(key)?.addEventListener("input", () => onChange?.());
    }
  }

  bind();
  return { readAdjustments, updatePreviews, load };
}
