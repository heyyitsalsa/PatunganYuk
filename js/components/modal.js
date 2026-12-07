import { iconSvg } from "./icons.js";
import { el, focusableWithin, lockBody } from "../utils/dom.js";

let openCount = 0;

function acquireLock() {
  openCount += 1;
  lockBody(true);
}

function releaseLock() {
  openCount = Math.max(0, openCount - 1);
  if (openCount === 0) lockBody(false);
}

export function openOverlay({
  variant = "modal",
  title,
  body = "",
  actions = [],
  dismissible = true,
  onClose,
  className = "",
} = {}) {
  const isSheet = variant === "sheet";
  const previousFocus = document.activeElement;
  const root = el(isSheet ? "div" : "div", {
    class: isSheet ? "sheet" : "modal",
    role: "dialog",
    "aria-modal": "true",
  });
  if (className) root.classList.add(className);

  const titleId = `overlay-title-${Date.now()}`;
  if (title) root.setAttribute("aria-labelledby", titleId);

  const scrim = el("div", { class: isSheet ? "sheet__scrim" : "modal__scrim" });
  const panel = el("div", { class: isSheet ? "sheet__panel" : "modal__panel" });

  if (isSheet) panel.append(el("div", { class: "sheet__handle", "aria-hidden": "true" }));

  if (title) {
    const head = el("div", { class: "cluster cluster--between" });
    head.append(
      el("h2", { class: isSheet ? "sheet__title" : "modal__title", id: titleId, text: title }),
      el("button", {
        class: "btn btn--icon",
        type: "button",
        "aria-label": "Tutup",
        html: iconSvg("x", { size: 18 }),
        onclick: () => close(),
      }),
    );
    panel.append(head);
  }

  const bodyNode = el("div", { class: isSheet ? "sheet__body" : "modal__body" });
  if (body instanceof Node) bodyNode.append(body);
  else bodyNode.innerHTML = body;
  panel.append(bodyNode);

  if (actions.length) {
    const actionWrap = el("div", { class: isSheet ? "sheet__actions" : "modal__actions" });
    for (const action of actions) {
      const button = el("button", {
        class: `btn ${action.variant ? `btn--${action.variant}` : "btn--primary"}`,
        type: "button",
        text: action.label,
      });
      if (action.autofocus) button.dataset.autofocus = "true";
      button.addEventListener("click", async () => {
        if (typeof action.onClick === "function") {
          const result = await action.onClick();
          if (result === false || action.keepOpen) return;
        }
        close();
      });
      actionWrap.append(button);
    }
    panel.append(actionWrap);
  }

  let closed = false;
  function close(result) {
    if (closed) return;
    closed = true;
    document.removeEventListener("keydown", onKeydown);
    root.remove();
    releaseLock();
    previousFocus?.focus?.();
    onClose?.(result);
  }

  function onKeydown(event) {
    if (event.key === "Escape" && dismissible) {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const focusables = focusableWithin(panel);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  scrim.addEventListener("click", () => {
    if (dismissible) close();
  });
  root.addEventListener("click", (event) => {
    if (event.target === root && dismissible) close();
  });
  document.addEventListener("keydown", onKeydown);
  root.append(scrim, panel);
  document.body.append(root);
  acquireLock();

  const initial =
    panel.querySelector("[data-autofocus]") ??
    panel.querySelector("input, textarea, select") ??
    focusableWithin(panel)[0];
  setTimeout(() => initial?.focus(), 30);

  return { root, close };
}

export function confirmDialog({
  title = "Konfirmasi",
  message = "",
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  danger = false,
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const overlay = openOverlay({
      title,
      body: `<p>${message}</p>`,
      dismissible: true,
      onClose: () => finish(false),
      actions: [
        {
          label: cancelLabel,
          variant: "outline",
          onClick: () => finish(false),
        },
        {
          label: confirmLabel,
          variant: danger ? "danger-solid" : "primary",
          autofocus: true,
          onClick: () => finish(true),
        },
      ],
    });
    overlay.root.addEventListener("click", (event) => {
      if (event.target === overlay.root) finish(false);
    });
  });
}
