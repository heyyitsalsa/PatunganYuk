/** Format native date inputs the way Figma displays them (e.g. "12 Agustus 1998"). */
import { parseDateOnly, isDateOnly } from "./date.js";

function formatLong(value) {
  const date = isDateOnly(value) ? parseDateOnly(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function sync(input, display) {
  if (!input.value) {
    display.textContent = input.dataset.datePlaceholder ?? "Pilih tanggal";
    display.classList.add("is-placeholder");
    return;
  }
  display.textContent = formatLong(input.value);
  display.classList.remove("is-placeholder");
}

export function enhanceDateInputs(root = document) {
  root.querySelectorAll('input[type="date"]').forEach((input) => {
    if (input.dataset.dateEnhanced === "true") return;
    input.dataset.dateEnhanced = "true";
    const wrap = input.closest(".input-wrap") ?? input.parentElement;
    if (!wrap) return;
    wrap.classList.add("date-field");
    const display = document.createElement("span");
    display.className = "date-field__display";
    display.setAttribute("aria-hidden", "true");
    wrap.appendChild(display);
    sync(input, display);
    input.addEventListener("input", () => sync(input, display));
    input.addEventListener("change", () => sync(input, display));
  });
}

export function refreshDateInputs(root = document) {
  root.querySelectorAll('input[type="date"]').forEach((input) => {
    const display = input.closest(".date-field")?.querySelector(".date-field__display");
    if (display) sync(input, display);
  });
}
