import "../../js/app.js";
import { getDb, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { updateSettings } from "../services/auth-service.js";
import { setLanguage, getStoredLanguage } from "../core/i18n.js";

let db;
let viewer;

const ROWS = [
  ["invitations", "Undangan grup", "Aktivitas di grup patunganmu"],
  ["expenses", "Anggota baru", "Aktivitas di grup patunganmu"],
  ["payments", "Pengeluaran baru", "Aktivitas di grup patunganmu"],
  ["reminders", "Tagihan baru", "Penting untuk penyelesaian tagihan"],
  ["confirmation", "Tenggat pembayaran", "Pengingat untuk penyelesaian tagihan"],
  ["support", "Konfirmasi pembayaran", "Penting untuk penyelesaian tagihan"],
];

function renderToggles() {
  const settings = viewer.settings.notifications ?? {};
  document.getElementById("notif-settings").innerHTML = ROWS.map(([key, title, meta]) => `
    <div class="settings-row">
      <div class="settings-row__body"><span class="settings-row__title">${title}</span><span class="settings-row__meta">${meta}</span></div>
      <label class="switch"><input type="checkbox" data-notif-setting="${key}" aria-label="${title}" ${settings[key] !== false ? "checked" : ""}><span class="switch__track"></span></label>
    </div>`).join("");
  document.getElementById("language-select").value = viewer.settings.language ?? getStoredLanguage(localStorage);
}

function save() {
  const notifications = Object.fromEntries([...document.querySelectorAll("[data-notif-setting]")].map((input) => [input.dataset.notifSetting, input.checked]));
  const language = document.getElementById("language-select").value;
  try {
    updateSettings(db, viewer.id, { notifications, language });
    setLanguage(language, { storage: localStorage });
    showToast("Pengaturan disimpan.", { type: "success" });
    setTimeout(() => location.href = "index.html", 400);
  } catch (error) {
    const box = document.querySelector("[data-form-error]");
    box.textContent = error.message;
    box.classList.add("is-visible");
  }
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({
    title: "Pengaturan Notifikasi",
    backHref: "index.html",
    action: `<button class="link" type="button" id="save-settings" style="font-size:11px">Simpan</button>`,
  });
  renderToggles();
  document.getElementById("save-settings").addEventListener("click", save);
}

boot();
