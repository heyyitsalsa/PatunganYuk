import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { openOverlay } from "../components/modal.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { escapeHtml } from "../utils/dom.js";
import { formatIDR, parseIDR } from "../utils/money.js";
import { enhanceDateInputs } from "../utils/date-field.js";
import { calculateDraft, loadDraft, saveDraft } from "../services/expense-draft.js";
import { initFeeInputs } from "../services/expense-fees.js";
import { getMediaUrl } from "../core/media.js";

let db;
let viewer;
let draft;
let items = [];
let feeControls = null;

function readItems() {
  return [...document.querySelectorAll("[data-item-index]")].map((row) => ({
    name: row.querySelector('[data-field="name"]').value,
    qty: Number(row.querySelector('[data-field="qty"]').value) || 1,
    unitPrice: parseIDR(row.querySelector('[data-field="price"]').value),
  }));
}

function renderItems() {
  const host = document.getElementById("items-editor");
  host.innerHTML = items.map((item, index) => `
    <div class="item-row" data-item-index="${index}">
      <span class="item-row__index">${index + 1}</span>
      <input data-field="name" value="${escapeHtml(item.name ?? "")}" placeholder="Nama item" aria-label="Nama item ${index + 1}">
      <input data-field="qty" type="number" inputmode="numeric" min="1" step="1" value="${item.qty ?? 1}" aria-label="Jumlah item ${index + 1}" class="item-row__qty">
      <input data-field="price" inputmode="numeric" value="${item.unitPrice ?? 0}" placeholder="Rp 0" aria-label="Harga item ${index + 1}" class="item-row__price">
      <button class="item-row__remove" type="button" data-remove-item="${index}" aria-label="Hapus item ${index + 1}">${iconSvg("trash", { size: 16 })}</button>
      <span class="item-row__subtotal">Subtotal ${formatIDR((Number(item.qty) || 1) * (Number(item.unitPrice) || 0))}</span>
    </div>`).join("");
  hydrateIcons(host);
}

function itemsSubtotal(rows = readItems()) {
  return rows.reduce((sum, item) => sum + (Number(item.qty) || 1) * (Number(item.unitPrice) || 0), 0);
}

function recalc() {
  try {
    const rows = readItems();
    const subtotal = itemsSubtotal(rows);
    feeControls?.refresh(subtotal);
    const feeState = feeControls?.read(subtotal) ?? { adjustments: {}, errors: [] };
    if (feeState.errors?.length) throw new Error(feeState.errors[0]);
    const result = calculateDraft({
      items: rows,
      adjustments: feeState.adjustments,
    });
    document.getElementById("draft-total").textContent = formatIDR(result.totals.total);
    document.querySelector("[data-form-error]").classList.remove("is-visible");
    document.querySelectorAll(".item-row").forEach((row) => {
      const qty = Number(row.querySelector('[data-field="qty"]').value) || 1;
      const price = parseIDR(row.querySelector('[data-field="price"]').value);
      row.querySelector(".item-row__subtotal").textContent = `Subtotal ${formatIDR(qty * price)}`;
    });
  } catch (error) {
    document.getElementById("draft-total").textContent = "—";
    const box = document.querySelector("[data-form-error]");
    box.textContent = error.message;
    box.classList.add("is-visible");
  }
}

async function submit() {
  const error = document.querySelector("[data-form-error]");
  const title = document.getElementById("expense-title").value.trim();
  if (!title) {
    error.textContent = "Nama pengeluaran wajib diisi.";
    error.classList.add("is-visible");
    return;
  }
  const button = document.getElementById("draft-submit");
  button.disabled = true;
  button.textContent = "Menyimpan…";
  try {
    const rows = readItems();
    const feeState = feeControls?.read(itemsSubtotal(rows)) ?? { adjustments: {}, feeInputs: {} };
    if (feeState.errors?.length) throw new Error(feeState.errors[0]);
    const result = saveDraft(db, {
      expenseId: draft.expense.id,
      groupId: draft.expense.groupId,
      viewer,
      title,
      date: document.getElementById("expense-date").value,
      source: "ocr",
      receiptMediaId: draft.expense.receiptMediaId,
      items: rows,
      adjustments: feeState.adjustments,
      feeInputs: feeState.feeInputs,
      note: "Hasil simulasi OCR",
    });
    location.href = draft.expense.groupId
      ? `../split-bill/setup.html?expenseId=${result.expenseId}`
      : `select-group.html?expenseId=${result.expenseId}`;
  } catch (err) {
    error.textContent = err.message;
    error.classList.add("is-visible");
    button.disabled = false;
    button.textContent = draft.expense.groupId ? "Lanjut Atur Pembagian" : "Pilih Grup Tujuan";
  }
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  const id = query("id");
  draft = id ? loadDraft(db, id) : null;
  if (!draft) {
    document.getElementById("main").innerHTML = `<div class="state state--error"><h1 class="state__title">Hasil pembacaan tidak ditemukan</h1><div class="state__actions"><a class="btn btn--primary btn--block" href="add.html">Kembali</a></div></div>`;
    return;
  }
  mountTopbar({
    title: "Hasil Pembacaan",
    backHref: draft.expense.groupId
      ? `ocr-capture.html?groupId=${draft.expense.groupId}`
      : "ocr-capture.html",
  });
  document.getElementById("draft-submit").textContent = draft.expense.groupId
    ? "Lanjut Atur Pembagian"
    : "Pilih Grup Tujuan";
  hydrateIcons(document);

  document.getElementById("expense-title").value = draft.expense.title;
  document.getElementById("expense-date").value = draft.expense.date;
  items = draft.items.map((item) => ({ name: item.name, qty: item.qty, unitPrice: item.unitPrice }));
  if (!items.length) items = [{ name: "", qty: 1, unitPrice: 0 }];
  enhanceDateInputs();
  renderItems();
  feeControls = initFeeInputs(document, draft.expense.adjustments, itemsSubtotal(), recalc);
  recalc();

  const previewWrap = document.getElementById("receipt-preview-wrap");
  const previewImg = document.getElementById("receipt-preview");
  let previewUrl = null;
  if (draft.expense.receiptMediaId) {
    try {
      previewUrl = await getMediaUrl(draft.expense.receiptMediaId);
    } catch {
      // preview is optional
    }
  }
  previewImg.src = previewUrl || "../../assets/images/receipt-demo.svg";
  previewImg.alt = "Foto struk";
  previewWrap.hidden = false;
  document.getElementById("view-receipt").addEventListener("click", () => {
    openOverlay({
      title: "Foto struk",
      body: `<img src="${previewImg.src}" alt="${previewImg.alt}" style="width:100%;border-radius:16px;border:1px solid var(--color-border)">`,
      actions: [{ label: "Tutup", variant: "primary" }],
    });
  });

  document.getElementById("add-item").addEventListener("click", () => {
    items = readItems();
    items.push({ name: "", qty: 1, unitPrice: 0 });
    renderItems();
    recalc();
  });
  document.getElementById("items-editor").addEventListener("input", () => {
    items = readItems();
    recalc();
  });
  document.getElementById("items-editor").addEventListener("click", (event) => {
    const remove = event.target.closest("[data-remove-item]");
    if (!remove) return;
    items = readItems();
    items.splice(Number(remove.dataset.removeItem), 1);
    if (!items.length) items.push({ name: "", qty: 1, unitPrice: 0 });
    renderItems();
    recalc();
  });
  document.getElementById("draft-submit").addEventListener("click", submit);
}

boot();
