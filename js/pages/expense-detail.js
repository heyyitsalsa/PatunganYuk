import "../../js/app.js";
import { getDb, query, requireViewer, badgeFor, subscribeDb } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { formatDateID } from "../utils/date.js";

let db;
let viewer;
let expense;
let items;
let group;
let allocations;
let viewerBill;

const CATEGORY_ICON = {
  food: "utensils",
  shopping: "shopping-bag",
  transport: "car",
  stay: "house",
  activity: "compass",
  other: "receipt",
};

function renderHero() {
  const creator = db.data.users.find((user) => user.id === expense.createdBy);
  const payer = db.data.users.find((user) => user.id === expense.payerUserId);
  const iconHost = document.getElementById("expense-icon");
  iconHost.dataset.category = expense.category ?? "other";
  iconHost.innerHTML = iconSvg(CATEGORY_ICON[expense.category] ?? "receipt", { size: 28 });
  document.getElementById("expense-group").textContent = group.name;
  document.getElementById("expense-title").textContent = expense.title;
  document.getElementById("expense-amount").textContent = formatIDR(expense.totals.total);
  document.getElementById("expense-date").textContent = formatDateID(expense.date);
  document.getElementById("expense-creator").innerHTML = `${avatarHtml(creator?.name ?? "?", { size: "sm" })}<span class="expense-person__name">${escapeHtml(creator?.name ?? "Anggota")}</span>`;
  document.getElementById("expense-payer").innerHTML = `${avatarHtml(payer?.name ?? "?", { size: "sm" })}<span class="expense-person__name">${escapeHtml(payer?.name ?? "Anggota")}</span>`;
  hydrateIcons(document);
}

function renderItems() {
  const rows = items.map((item) => `<div class="detail-row"><span>${escapeHtml(item.name)}<br><small class="text-muted">${item.qty} × ${formatIDR(item.unitPrice)}</small></span><strong>${formatIDR(item.lineTotal)}</strong></div>`).join("");
  document.getElementById("items-card").innerHTML = rows || `<p class="card__meta">Belum ada item.</p>`;
  const a = expense.adjustments;
  document.getElementById("fees-card").innerHTML = `
    <div class="detail-row"><span>Subtotal item</span><strong>${formatIDR(expense.totals.subtotal)}</strong></div>
    ${expense.totals.tax ? `<div class="detail-row"><span>Pajak</span><strong>${formatIDR(expense.totals.tax)}</strong></div>` : ""}
    ${expense.totals.service ? `<div class="detail-row"><span>Ongkir / layanan</span><strong>${formatIDR(expense.totals.service)}</strong></div>` : ""}
    ${expense.totals.tip ? `<div class="detail-row"><span>Tip</span><strong>${formatIDR(expense.totals.tip)}</strong></div>` : ""}
    ${expense.totals.discount ? `<div class="detail-row"><span>Diskon</span><strong class="text-success">−${formatIDR(expense.totals.discount)}</strong></div>` : ""}
    ${expense.totals.other ? `<div class="detail-row"><span>${escapeHtml(a.otherLabel || "Biaya lainnya")}</span><strong>${formatIDR(expense.totals.other)}</strong></div>` : ""}
    <div class="detail-row detail-row--total"><span>Total</span><strong>${formatIDR(expense.totals.total)}</strong></div>`;
}

function renderAllocations() {
  if (expense.splitStatus !== "final") {
    document.getElementById("allocation-section").hidden = true;
    document.getElementById("draft-note").hidden = false;
    return;
  }
  document.getElementById("allocation-section").hidden = false;
  document.getElementById("draft-note").hidden = true;
  document.getElementById("allocation-meta").textContent = `${allocations.length} anggota ikut menanggung`;
  document.getElementById("allocation-card").innerHTML = allocations.map((bill) => {
    const member = db.data.members.find((row) => row.id === bill.memberId);
    const user = db.data.users.find((row) => row.id === member?.userId);
    return `<div class="split-member-row">
      ${avatarHtml(user?.name ?? "?", { size: "md" })}
      <span class="split-member-row__body"><span class="split-member-row__name">${escapeHtml(user?.name ?? "Anggota")}${user?.id === viewer.id ? " (Kamu)" : ""}</span><span class="split-member-row__meta">${bill.isPayerAllocation ? "Penanggung dana" : "Bagian tagihan"}</span><span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px">${badgeFor(bill.status)}${bill.status === "pending" && bill.payerUserId === viewer.id && bill.currentPaymentId ? `<a class="btn btn--primary btn--sm" href="../payments/verify.html?payment=${bill.currentPaymentId}" style="min-height:28px;padding:0 10px;font-size:11px;border-radius:999px">Verifikasi</a>` : ""}</span></span>
      <span class="split-member-row__amount">${formatIDR(bill.amount)}</span>
    </div>`;
  }).join("");
}

function setupAction() {
  const button = document.getElementById("expense-action");
  if (expense.splitStatus !== "final") {
    button.textContent = "Atur Pembagian";
    button.onclick = () => { location.href = `../split-bill/setup.html?expenseId=${expense.id}`; };
    return;
  }
  if (viewerBill && viewerBill.payableAmount > 0) {
    if (viewerBill.status === "pending") {
      button.textContent = "Lihat Status Pembayaran";
      button.onclick = () => { location.href = `../payments/status.html?bill=${viewerBill.id}`; };
    } else if (viewerBill.status === "verified") {
      button.textContent = "Lihat Status Pembayaran";
      button.onclick = () => { location.href = `../payments/status.html?bill=${viewerBill.id}`; };
    } else {
      button.textContent = viewerBill.status === "rejected" ? "Unggah Ulang Bukti" : "Transfer Sekarang";
      button.onclick = () => { location.href = `../payments/transfer.html?bill=${viewerBill.id}`; };
    }
    return;
  }
  if (group.status === "completed") {
    button.textContent = "Kembali ke Grup";
    button.onclick = () => { location.href = `../groups/detail.html?id=${group.id}`; };
    return;
  }
  button.textContent = "Kembali ke Grup";
  button.onclick = () => { location.href = `../groups/detail.html?id=${group.id}`; };
}

function refreshExpense() {
  const latest = db.find("expenses", expense.id);
  if (!latest) return;
  expense = latest;
  group = db.data.groups.find((row) => row.id === expense.groupId);
  items = db.data.expense_items.filter((item) => item.expenseId === expense.id).sort((a, b) => a.position - b.position);
  allocations = db.data.expense_allocations.filter((bill) => bill.expenseId === expense.id);
  viewerBill = allocations.find((bill) => {
    const member = db.data.members.find((row) => row.id === bill.memberId);
    return member?.userId === viewer.id && bill.payableAmount > 0;
  });
  renderHero();
  renderItems();
  renderAllocations();
  setupAction();
  hydrateIcons(document);
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  const id = query("id");
  expense = db.find("expenses", id);
  if (!expense) {
    document.getElementById("main").innerHTML = `<div class="state state--error"><h1 class="state__title">Pengeluaran tidak ditemukan</h1><div class="state__actions"><a class="btn btn--primary btn--block" href="../groups/index.html">Kembali</a></div></div>`;
    return;
  }
  group = db.data.groups.find((row) => row.id === expense.groupId);
  items = db.data.expense_items.filter((item) => item.expenseId === expense.id).sort((a, b) => a.position - b.position);
  allocations = db.data.expense_allocations.filter((bill) => bill.expenseId === expense.id);
  viewerBill = allocations.find((bill) => {
    const member = db.data.members.find((row) => row.id === bill.memberId);
    return member?.userId === viewer.id && bill.payableAmount > 0;
  });

  mountTopbar({ title: "Detail Pengeluaran", backHref: `../groups/detail.html?id=${expense.groupId}` });
  renderHero();
  renderItems();
  renderAllocations();
  setupAction();
  hydrateIcons(document);
  subscribeDb(db, refreshExpense);

  document.getElementById("edit-expense").addEventListener("click", () => {
    if (expense.splitStatus === "draft") {
      location.href = `manual.html?id=${expense.id}&groupId=${expense.groupId}`;
    } else {
      const hasPayment = db.data.payments.some((payment) => payment.expenseId === expense.id);
      if (hasPayment) {
        showToast("Pengeluaran yang sudah memiliki pembayaran tidak dapat diedit.", { type: "warning" });
      } else {
        showToast("Edit pengeluaran final akan tersedia pada phase berikutnya.", { type: "info" });
      }
    }
  });
}

boot();
