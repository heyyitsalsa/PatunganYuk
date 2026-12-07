import "../../js/app.js";
import { getDb, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons } from "../components/icons.js";

async function boot() {
  const db = await getDb();
  const viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Privasi & Keamanan", backHref: "index.html" });
  hydrateIcons(document);
  document.getElementById("two-factor").addEventListener("change", (event) => {
    showToast(event.target.checked ? "Verifikasi dua langkah diaktifkan (simulasi)." : "Verifikasi dua langkah dimatikan.", { type: "info" });
  });
}

boot();
