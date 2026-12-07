import "../../js/app.js";
import { getDb, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { changePassword } from "../services/auth-service.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";

let db;
let viewer;

async function submit(event) {
  event.preventDefault();
  const error = document.querySelector("[data-form-error]");
  const current = document.getElementById("current-password").value;
  const next = document.getElementById("new-password").value;
  const confirm = document.getElementById("confirm-password").value;
  try {
    if (next.length < 8) throw new Error("Kata sandi baru minimal 8 karakter.");
    if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) throw new Error("Gunakan kombinasi huruf dan angka.");
    if (next !== confirm) throw new Error("Konfirmasi kata sandi tidak cocok.");
    changePassword(db, viewer.id, { currentPassword: current, newPassword: next });
    showToast("Kata sandi berhasil diubah.", { type: "success" });
    setTimeout(() => location.href = "privacy.html", 450);
  } catch (err) {
    error.textContent = err.message;
    error.classList.add("is-visible");
  }
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Ubah Kata Sandi", backHref: "privacy.html" });
  hydrateIcons(document);
  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.querySelector(button.dataset.passwordToggle);
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.innerHTML = iconSvg(show ? "eye" : "eye-off", { size: 18 });
    });
  });
  document.getElementById("password-form").addEventListener("submit", submit);
}

boot();
