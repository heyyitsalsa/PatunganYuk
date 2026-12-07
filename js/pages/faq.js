import "../../js/app.js";
import { getDb, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";

async function boot() {
  const db = await getDb();
  const viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Bantuan / FAQ", backHref: "index.html" });
  hydrateIcons(document);

  document.querySelectorAll("[data-faq]").forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    trigger.setAttribute("aria-expanded", String(item.classList.contains("is-open")));
    trigger.addEventListener("click", () => {
      const open = item.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", String(open));
      trigger.querySelector("[data-icon]")?.style.setProperty("transform", open ? "rotate(90deg)" : "");
    });
  });

  document.getElementById("faq-search").addEventListener("input", (event) => {
    const query = event.target.value.trim().toLowerCase();
    document.querySelectorAll("[data-faq]").forEach((item) => {
      item.hidden = query && !item.textContent.toLowerCase().includes(query);
    });
  });

  document.getElementById("faq-support").addEventListener("click", () => {
    showToast("Dukungan demo: support@patunganyuk.id", { type: "info", duration: 5000 });
  });
}

boot();
