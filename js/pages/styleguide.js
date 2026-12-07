import "../../js/app.js";
import { confirmDialog, openOverlay } from "../components/modal.js";
import { openSheet } from "../components/sheet.js";
import { showToast } from "../components/toast.js";
import { initAccordions } from "../components/accordion.js";
import { iconSvg } from "../components/icons.js";

initAccordions(document);

document.querySelectorAll("[data-password-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.querySelector(button.dataset.passwordToggle);
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
    button.innerHTML = iconSvg(show ? "eye-off" : "eye", { size: 18 });
  });
});

document.querySelectorAll("[data-stepper]").forEach((stepper) => {
  const value = stepper.querySelector("[data-step-value]");
  stepper.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = Math.max(0, Math.min(99, Number(value.textContent) + Number(button.dataset.step)));
      value.textContent = String(next);
    });
  });
});

document.querySelectorAll("[role='tablist']").forEach((tablist) => {
  tablist.querySelectorAll("[role='tab']").forEach((tab) => {
    tab.addEventListener("click", () => {
      tablist.querySelectorAll("[role='tab']").forEach((other) => other.setAttribute("aria-selected", "false"));
      tab.setAttribute("aria-selected", "true");
    });
  });
});

document.getElementById("demo-modal")?.addEventListener("click", () => {
  openOverlay({
    title: "Hapus pengeluaran?",
    body: "<p>Pengeluaran <strong>Makan Malam Tim</strong> akan dihapus. Tindakan ini tidak dapat dibatalkan.</p>",
    actions: [
      { label: "Batal", variant: "outline" },
      { label: "Hapus", variant: "danger-solid", onClick: () => showToast("Pengeluaran dihapus (demo).", { type: "success" }) },
    ],
  });
});

document.getElementById("demo-sheet")?.addEventListener("click", () => {
  openSheet({
    title: "Pilih metode pembagian",
    body: "<p>Pilih cara membagi tagihan. Kamu bisa mengubahnya sebelum menyimpan.</p>",
    actions: [
      { label: "Bagi Rata", variant: "secondary", onClick: () => showToast("Mode Bagi Rata dipilih.", { type: "info" }) },
      { label: "Nominal Khusus", variant: "primary", onClick: () => showToast("Mode Nominal Khusus dipilih.", { type: "info" }) },
    ],
  });
});

document.getElementById("demo-toast")?.addEventListener("click", () => {
  showToast("Perubahan berhasil disimpan.", { type: "success" });
});

document.getElementById("demo-confirm")?.addEventListener("click", async () => {
  const ok = await confirmDialog({
    title: "Selesaikan grup?",
    message: "Semua tagihan harus lunas sebelum grup dapat diselesaikan.",
    confirmLabel: "Selesaikan",
    danger: false,
  });
  if (ok) showToast("Grup ditandai selesai (demo).", { type: "success" });
});
