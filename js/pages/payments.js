import "../../js/app.js";
import { getDb, query, requireViewer, badgeFor, subscribeDb } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { userBills, primaryBankAccount } from "../services/selectors.js";

const CATEGORY_ICON = { food: "utensils", shopping: "shopping-bag", transport: "car", stay: "house", activity: "compass", other: "receipt" };

let db;
let viewer;
let groupId = null;
let bills = [];
let filter = "all";

function filtered() {
  return bills.filter((row) => filter === "all" || row.bill.status === filter);
}

function renderSummary() {
  const unpaid = bills.filter((row) => row.bill.status !== "verified");
  const total = unpaid.reduce((sum, row) => sum + row.bill.payableAmount, 0);
  document.getElementById("bills-total").textContent = formatIDR(total);
  document.getElementById("bills-meta").textContent = `${unpaid.length} tagihan belum lunas`;
}

function actionFor(row) {
  const { bill } = row;
  if (bill.status === "pending") {
    return `<a class="btn btn--outline btn--block" href="status.html?bill=${bill.id}">Periksa Bukti Transfer</a>`;
  }
  if (bill.status === "rejected") {
    return `<a class="btn btn--primary btn--block" href="upload.html?bill=${bill.id}">Kirim Ulang Bukti</a>`;
  }
  if (bill.status === "verified") {
    return `<a class="btn btn--secondary btn--block" href="status.html?bill=${bill.id}">Lihat Detail</a>`;
  }
  return `<a class="btn btn--primary btn--block" href="transfer.html?bill=${bill.id}">Bayar Sekarang</a>`;
}

function render() {
  const host = document.getElementById("bill-list");
  const rows = filtered();
  document.querySelectorAll("[data-filter]").forEach((tab) => {
    tab.setAttribute("aria-selected", String(tab.dataset.filter === filter));
  });
  if (!rows.length) {
    host.innerHTML = `<div class="state state--empty">
      <div class="state__icon">${iconSvg("check-circle", { size: 32 })}</div>
      <h3 class="state__title">Tidak ada tagihan</h3>
      <p class="state__text">${filter === "all" ? "Semua tagihanmu sudah beres." : "Tidak ada tagihan dengan status ini."}</p>
    </div>`;
    hydrateIcons(host);
    return;
  }

  host.innerHTML = rows.map((row) => {
    const bank = primaryBankAccount(db.data, row.bill.payerUserId);
    return `<article class="bill-card">
      <div class="bill-card__head">
        <span class="bill-card__icon" data-category="${escapeHtml(row.expense.category ?? "other")}">${iconSvg(CATEGORY_ICON[row.expense.category] ?? "receipt", { size: 20 })}</span>
        <span class="bill-card__body">
          <span class="bill-card__title">${escapeHtml(row.expense.title)}</span>
          <span class="bill-card__meta">${escapeHtml(row.group.name)}</span>
        </span>
        ${badgeFor(row.bill.status)}
      </div>
      <div class="bill-card__amount-row">
        <span><span class="bill-card__label">Tagihan kamu</span><br><strong class="bill-card__amount">${formatIDR(row.bill.payableAmount)}</strong></span>
      </div>
      <div class="bill-payee">
        ${avatarHtml(row.creditor?.name ?? "?", { size: "sm" })}
        <span class="bill-payee__body"><span class="bill-payee__name">Bayar kepada ${escapeHtml(row.creditor?.name ?? "penerima")}</span><span class="bill-payee__meta">${bank ? `${escapeHtml(bank.bankName)} · ${escapeHtml(bank.accountNumber)}` : "Rekening belum diatur"}</span></span>
        ${bank ? `<button class="btn btn--icon" type="button" data-copy="${escapeHtml(bank.accountNumber)}" aria-label="Salin nomor rekening">${iconSvg("copy", { size: 16 })}</button>` : ""}
      </div>
      <div class="bill-card__actions">${actionFor(row)}</div>
    </article>`;
  }).join("");
  hydrateIcons(host);
  host.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      await navigator.clipboard?.writeText(button.dataset.copy);
      showToast("Nomor rekening disalin.", { type: "success" });
    });
  });
}

function renderVerifications() {
  const pending = db.data.payments
    .filter((payment) => payment.toUserId === viewer.id && payment.status === "pending" && (!groupId || payment.groupId === groupId))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  let section = document.getElementById("verify-section");
  if (!pending.length) {
    section?.remove();
    return;
  }
  if (!section) {
    section = document.createElement("section");
    section.id = "verify-section";
    section.className = "section";
    section.style.marginTop = "20px";
    document.getElementById("main").appendChild(section);
  }
  section.innerHTML = `
    <div class="section-head">
      <div><h2>Perlu verifikasi</h2><p class="section-head__meta">${pending.length} bukti transfer menunggu persetujuanmu.</p></div>
    </div>
    ${pending.map((payment) => {
      const expense = db.find("expenses", payment.expenseId);
      const group = db.find("groups", payment.groupId);
      const debtor = db.data.users.find((user) => user.id === payment.fromUserId);
      return `<article class="bill-card">
        <div class="bill-card__head">
          <span class="bill-card__icon" data-category="${escapeHtml(expense?.category ?? "other")}">${iconSvg(CATEGORY_ICON[expense?.category] ?? "receipt", { size: 20 })}</span>
          <span class="bill-card__body">
            <span class="bill-card__title">${escapeHtml(expense?.title ?? "Pengeluaran")}</span>
            <span class="bill-card__meta">${escapeHtml(debtor?.name ?? "Anggota")} · ${escapeHtml(group?.name ?? "Grup")}</span>
          </span>
          <span class="badge badge--pending">Menunggu Verifikasi</span>
        </div>
        <div class="bill-card__amount-row">
          <span><span class="bill-card__label">Nominal transfer</span><br><strong class="bill-card__amount">${formatIDR(payment.amount)}</strong></span>
        </div>
        <div class="bill-card__actions">
          <a class="btn btn--primary btn--block" href="verify.html?payment=${payment.id}">Verifikasi Pembayaran</a>
        </div>
      </article>`;
    }).join("")}`;
  hydrateIcons(section);
}

function refresh() {
  bills = userBills(db.data, viewer.id, { includeSettled: true })
    .filter((row) => !groupId || row.bill.groupId === groupId);
  renderSummary();
  render();
  renderVerifications();
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  groupId = query("groupId");
  const back = groupId ? `../groups/detail.html?id=${groupId}` : "../home/index.html";
  mountTopbar({ title: "Daftar Tagihan", backHref: back });
  hydrateIcons(document);

  document.querySelectorAll("[data-filter]").forEach((tab) => {
    tab.addEventListener("click", () => {
      filter = tab.dataset.filter;
      render();
    });
  });
  refresh();
  subscribeDb(db, refresh);
}

boot();
