import { qsa } from "../utils/dom.js";

function setOpen(accordion, open, trigger, panel) {
  accordion.classList.toggle("is-open", open);
  trigger.setAttribute("aria-expanded", String(open));
  panel.toggleAttribute("inert", !open);
  panel.setAttribute("aria-hidden", String(!open));
}

export function initAccordions(root = document) {
  qsa("[data-accordion]", root).forEach((accordion) => {
    const trigger = accordion.querySelector("[data-accordion-trigger]");
    const panel = accordion.querySelector("[data-accordion-panel]");
    if (!trigger || !panel) return;

    if (!panel.id) panel.id = `accordion-panel-${Math.random().toString(36).slice(2, 9)}`;
    trigger.setAttribute("aria-controls", panel.id);
    if (!trigger.hasAttribute("aria-expanded")) trigger.setAttribute("aria-expanded", "false");

    const initiallyOpen = trigger.getAttribute("aria-expanded") === "true" || accordion.classList.contains("is-open");
    setOpen(accordion, initiallyOpen, trigger, panel);

    trigger.addEventListener("click", () => {
      const willOpen = trigger.getAttribute("aria-expanded") !== "true";
      const group = accordion.closest("[data-accordion-group]");
      if (willOpen && group?.hasAttribute("data-accordion-single")) {
        qsa("[data-accordion]", group).forEach((other) => {
          if (other === accordion) return;
          const otherTrigger = other.querySelector("[data-accordion-trigger]");
          const otherPanel = other.querySelector("[data-accordion-panel]");
          if (otherTrigger && otherPanel) setOpen(other, false, otherTrigger, otherPanel);
        });
      }
      setOpen(accordion, willOpen, trigger, panel);
      accordion.dispatchEvent(new CustomEvent("accordion:toggle", {
        bubbles: true,
        detail: { open: willOpen },
      }));
    });
  });
}
