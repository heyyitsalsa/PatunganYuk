import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { openOverlay } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { compressImage, putMedia, validateImageFile } from "../core/media.js";
import { saveDraft } from "../services/expense-draft.js";
import { todayIso } from "../utils/date.js";
import { createId } from "../utils/id.js";

let db;
let viewer;
let groupId;
let currentFile = null;
let previewUrl = null;

const DUMMY_ITEMS = [
  { name: "Nasi Goreng Seafood", qty: 1, unitPrice: 35000, category: "food" },
  { name: "Ayam Bakar", qty: 1, unitPrice: 45000, category: "food" },
  { name: "Es Teh", qty: 1, unitPrice: 10000, category: "food" },
  { name: "Kentang Goreng", qty: 1, unitPrice: 25000, category: "food" },
];

function showError(message) {
  showToast(message, { type: "danger" });
}

async function handleFile(file) {
  try {
    validateImageFile(file);
    currentFile = file;
    const compressed = await compressImage(file, { maxSize: 1600, quality: 0.84 });
    currentFile = compressed;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(compressed);
    const preview = document.getElementById("preview");
    preview.src = previewUrl;
    preview.hidden = false;
    document.getElementById("placeholder").hidden = true;
    document.getElementById("ocr-instruction").textContent = "Struk siap dibaca";
    document.getElementById("ocr-hint").textContent = "Ketuk tombol putih untuk membaca struk.";
    document.getElementById("read-receipt").setAttribute("aria-label", "Baca struk");
  } catch (error) {
    showError(error.message ?? "File tidak valid.");
  }
}

async function readReceipt() {
  if (!currentFile) {
    showError("Pilih foto struk terlebih dahulu.");
    return;
  }
  const loading = document.getElementById("loading");
  loading.hidden = false;
  let receiptMediaId = null;
  try {
    const id = createId("med");
    await putMedia({
      id,
      kind: "receipt",
      blob: currentFile,
      mime: currentFile.type || "image/jpeg",
      size: currentFile.size,
      ownerUserId: viewer.id,
      createdAt: new Date().toISOString(),
    });
    receiptMediaId = id;
  } catch {
    // OCR can still continue without a persisted preview.
  }

  setTimeout(() => {
    try {
      const result = saveDraft(db, {
        groupId,
        viewer,
        title: "Struk Makan",
        date: todayIso(),
        source: "ocr",
        receiptMediaId,
        items: DUMMY_ITEMS,
        adjustments: {},
        note: "Hasil simulasi OCR",
      });
      location.href = `ocr-review.html?id=${result.expenseId}${groupId ? `&groupId=${groupId}` : ""}`;
    } catch (error) {
      loading.hidden = true;
      showError(error.message ?? "Gagal menyimpan hasil pembacaan.");
    }
  }, 1800);
}

function simulateFailure() {
  const main = document.getElementById("main");
  main.innerHTML = `<div class="state state--error" style="width:100%;margin-top:20px">
    <div class="state__icon">${iconSvg("alert-triangle", { size: 32 })}</div>
    <h1 class="state__title">Struk belum bisa dibaca</h1>
    <p class="state__text">Pastikan foto terang, tidak buram, dan seluruh isi struk terlihat. Kamu juga bisa input manual.</p>
    <div class="state__actions">
      <button class="btn btn--primary btn--block" type="button" id="retry-ocr">Coba lagi</button>
      <a class="btn btn--secondary btn--block" href="manual.html${groupId ? `?groupId=${groupId}` : ""}">Input manual</a>
    </div>
  </div>`;
  hydrateIcons(main);
  main.querySelector("#retry-ocr").addEventListener("click", () => location.reload());
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  groupId = query("groupId") || null;
  mountTopbar({
    title: "Foto Struk",
    backHref: groupId ? `add.html?groupId=${groupId}` : "add.html",
    action: `<button class="btn btn--icon" type="button" id="ocr-help" aria-label="Bantuan foto struk"><span data-icon="help-circle" data-icon-size="18"></span></button>`,
  });
  hydrateIcons(document);

  document.getElementById("pick-gallery").addEventListener("click", () => document.getElementById("gallery-input").click());
  document.getElementById("gallery-input").addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) handleFile(file);
  });
  document.getElementById("camera-input").addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) handleFile(file);
  });
  document.getElementById("read-receipt").addEventListener("click", () => {
    if (currentFile) readReceipt();
    else document.getElementById("camera-input").click();
  });
  document.getElementById("flash-toggle").addEventListener("click", () => {
    document.getElementById("ocr-frame").classList.toggle("is-flash");
    showToast("Flash simulasi diaktifkan.", { type: "info", duration: 1800 });
  });
  if (query("demoFail") === "1") simulateFailure();
  document.getElementById("ocr-help").addEventListener("click", () => {
    openOverlay({
      title: "Tips foto struk",
      body: "<p>Gunakan cahaya yang cukup, letakkan struk di permukaan datar, dan pastikan seluruh struk masuk ke bingkai. Hindari bayangan dan foto buram.</p>",
      actions: [{ label: "Mengerti", variant: "primary" }],
    });
  });
}

boot();
