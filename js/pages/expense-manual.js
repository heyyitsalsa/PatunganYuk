import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { escapeHtml } from "../utils/dom.js";
import { formatIDR, parseIDR } from "../utils/money.js";
import { todayIso } from "../utils/date.js";
import { enhanceDateInputs } from "../utils/date-field.js";
import { calculateDraft, loadDraft, saveDraft } from "../services/expense-draft.js";

let db;
let viewer;
let groupId;
let expenseId = query("id");
let items = [{ name: "", qty: 1, unitPrice: 0 }];

function readItems() {
  return [...document.querySelectorAll("[data-item-index]")].map((row, index) => ({
    name: row.querySelector('[data-field="name"]').value,
    qty: Number(row.querySelector('[data-field="qty"]').value) || 1,
    unitPrice: parseIDR(row.querySelector('[data-field="price"]').value),
    index,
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
      <span class="item-row__subtotal" data-subtotal="${index}">Subtotal ${formatIDR((Number(item.qty) || 1) * (Number(item.unitPrice) || 0))}</span>
    </div>`).join("");
  hydrateIcons(host);
}

function fee(name) {
  return parseIDR(document.getElementById(`fee-${name}`).value);
}

function recalc() {
  const totalHost = document.getElementById("draft-total");
  const error = document.querySelector("[data-form-error]");
  try {
    const result = calculateDraft({
      items: readItems(),
      adjustments: {
        taxAmount: fee("tax"),
        serviceAmount: fee("service"),
        discountAmount: fee("discount"),
        tipAmount: fee("tip"),
        otherAmount: fee("other"),
      },
    });
    totalHost.textContent = formatIDR(result.totals.total);
    error.classList.remove("is-visible");
    document.querySelectorAll("[data-subtotal]").forEach((node, index) => {
      const item = readItems()[index];
      if (item) node.textContent = `Subtotal ${formatIDR((Number(item.qty) || 1) * (Number(item.unitPrice) || 0))}`;
    });
  } catch (err) {
    totalHost.textContent = "—";
    error.textContent = err.message;
    error.classList.add("is-visible");
  }
}

async function submit() {
  const error = document.querySelector("[data-form-error]");
  const title = document.getElementById("expense-title").value.trim();
  const date = document.getElementById("expense-date").value;
  if (!title) {
    error.textContent = "Nama pengeluaran wajib diisi.";
    error.classList.add("is-visible");
    document.getElementById("expense-title").focus();
    return;
  }
  if (!date) {
    error.textContent = "Tanggal wajib diisi.";
    error.classList.add("is-visible");
    return;
  }
  const button = document.getElementById("draft-submit");
  button.disabled = true;
  button.textContent = "Menyimpan…";
  try {
    const result = saveDraft(db, {
      expenseId,
      groupId,
      viewer,
      title,
      date,
      source: "manual",
      items: readItems(),
      adjustments: {
        taxAmount: fee("tax"),
        serviceAmount: fee("service"),
        discountAmount: fee("discount"),
        tipAmount: fee("tip"),
        otherAmount: fee("other"),
      },
    });
    location.href = groupId
      ? `../split-bill/setup.html?expenseId=${result.expenseId}`
      : `select-group.html?expenseId=${result.expenseId}`;
  } catch (err) {
    error.textContent = err.message;
    error.classList.add("is-visible");
    button.disabled = false;
    button.textContent = groupId ? "Lanjut Atur Pembagian" : "Pilih Grup Tujuan";
  }
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  groupId = query("groupId");
  if (!groupId && expenseId) groupId = db.find("expenses", expenseId)?.groupId ?? null;
  if (groupId && !db.data.members.some((row) => row.groupId === groupId && row.userId === viewer.id && row.status === "active")) {
    document.getElementById("main").innerHTML = `<div class="state state--error"><h1 class="state__title">Grup tidak ditemukan</h1><div class="state__actions"><a class="btn btn--primary btn--block" href="../groups/index.html">Kembali</a></div></div>`;
    return;
  }
  mountTopbar({
    title: "Input Manual",
    backHref: groupId ? `../groups/detail.html?id=${groupId}` : "add.html",
  });
  document.getElementById("draft-submit").textContent = groupId ? "Lanjut Atur Pembagian" : "Pilih Grup Tujuan";
  document.getElementById("expense-date").value = todayIso();
  hydrateIcons(document);

  if (expenseId) {
    const draft = loadDraft(db, expenseId);
    if (draft) {
      document.getElementById("expense-title").value = draft.expense.title;
      document.getElementById("expense-date").value = draft.expense.date;
      document.getElementById("fee-tax").value = draft.expense.adjustments.taxAmount || "";
      document.getElementById("fee-service").value = draft.expense.adjustments.serviceAmount || "";
      document.getElementById("fee-discount").value = draft.expense.adjustments.discountAmount || "";
      document.getElementById("fee-tip").value = draft.expense.adjustments.tipAmount || "";
      document.getElementById("fee-other").value = draft.expense.adjustments.otherAmount || "";
      if (draft.items.length) {
        items = draft.items.map((item) => ({ name: item.name, qty: item.qty, unitPrice: item.unitPrice }));
      }
    }
  }

  enhanceDateInputs();
  renderItems();
  recalc();

  document.getElementById("add-item").addEventListener("click", () => {
    items = readItems();
    items.push({ name: "", qty: 1, unitPrice: 0 });
    renderItems();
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

  document.querySelectorAll(".fee-row input").forEach((input) => input.addEventListener("input", recalc));
  document.getElementById("draft-submit").addEventListener("click", submit);
}

boot();
