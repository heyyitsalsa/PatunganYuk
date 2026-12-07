import { iconSvg } from "./icons.js";
import { el } from "../utils/dom.js";

const ICONS = {
  success: "check-circle",
  danger: "alert-circle",
  warning: "alert-triangle",
  info: "info",
};

function region() {
  let node = document.querySelector(".toast-region");
  if (!node) {
    node = el("div", { class: "toast-region", role: "status", "aria-live": "polite" });
    document.body.append(node);
  }
  return node;
}

export function showToast(message, { type = "info", duration = 4200, action } = {}) {
  const host = region();
  const toast = el("div", { class: `toast toast--${type}` });
  toast.innerHTML = `
    <span class="toast__icon">${iconSvg(ICONS[type] ?? ICONS.info, { size: 20, className: "toast__icon" })}</span>
    <span class="toast__message"></span>
    <button class="toast__close" type="button" aria-label="Tutup notifikasi">${iconSvg("x", { size: 16, className: "icon" })}</button>
  `;
  toast.querySelector(".toast__message").textContent = message;

  if (action?.label && typeof action.onClick === "function") {
    const button = el("button", { class: "link", type: "button", text: action.label });
    button.addEventListener("click", () => {
      action.onClick();
      dismiss();
    });
    toast.querySelector(".toast__message").append(" ", button);
  }

  let timer = null;
  const dismiss = () => {
    clearTimeout(timer);
    toast.style.opacity = "0";
    toast.style.transform = "translateY(6px)";
    setTimeout(() => toast.remove(), 150);
  };

  toast.querySelector(".toast__close").addEventListener("click", dismiss);
  host.append(toast);
  if (duration > 0) timer = setTimeout(dismiss, duration);
  return dismiss;
}
