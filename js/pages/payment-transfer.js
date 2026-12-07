import "../../js/app.js";
import { getDb, query, requireViewer, badgeFor } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { primaryBankAccount, userBankAccounts } from "../services/selectors.js";

let db;
let viewer;
let bill;
let expense;
let group;
let creditor;
let destination;
let sourceId;

function renderSources() {
  const accounts = userBankAccounts(db.data, viewer.id);
  const host = document.getElementById("source-list");
  if (!accounts.length) {
    host.innerHTML = `<div class="callout callout--warning" style="margin-top:8px"><span data-icon="alert-circle" data-icon-size="18"></span><span>Belum ada rekening sumber. Tambahkan rekening di profil agar ringkasan pembayaran lengkap.</span></div>`;
    document.getElementById("summary-from").textContent = "Rekening belum diatur";
    return;
  }
  sourceId = sourceId ?? accounts.find((account) => account.isPrimary)?.id ?? accounts[0].id;
  host.innerHTML = accounts.map((account) => `
    <button class="source-option ${sourceId === account.id ? "is-selected" : ""}" type="button" data-source="${account.id}">
      <span class="list-item__icon" style="width:36px;height:36px">${iconSvg("credit-card", { size: 18 })}</span>
      <span class="source-option__body"><span class="source-option__name">${escapeHtml(account.bankName)}</span><span class="source-option__meta">${account.isPrimary ? "Rekening utama · " : ""}${escapeHtml(account.accountHolder)}</span></span>
      <span class="payer-radio ${sourceId === account.id ? "is-selected" : ""}" style="${sourceId === account.id ? "border-color:var(--color-primary-500);background:var(--color-primary-500);color:#fff" : ""}">${sourceId === account.id ? iconSvg("check", { size: 14 }) : ""}</span>
    </button>`).join("");
  hydrateIcons(host);
  const selected = accounts.find((account) => account.id === sourceId);
  document.getElementById("summary-from").textContent = selected ? `${selected.bankName} · ${selected.accountHolder}` : "—";
  host.querySelectorAll("[data-source]").forEach((button) => {
    button.addEventListener("click", () => {
      sourceId = button.dataset.source;
      renderSources();
    });
  });
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  bill = db.find("expense_allocations", query("bill"));
  if (!bill) {
    document.getElementById("main").innerHTML = `<div class="state state--error"><h1 class="state__title">Tagihan tidak ditemukan</h1><div class="state__actions"><a class="btn btn--primary btn--block" href="index.html">Kembali</a></div></div>`;
    return;
  }
  if (bill.status === "pending" || bill.status === "verified") {
    location.replace(`status.html?bill=${bill.id}`);
    return;
  }
  expense = db.find("expenses", bill.expenseId);
  group = db.find("groups", bill.groupId);
  creditor = db.data.users.find((user) => user.id === bill.payerUserId);
  const member = db.data.members.find((row) => row.id === bill.memberId);
  if (member?.userId !== viewer.id) {
    location.replace("index.html");
    return;
  }
  destination = primaryBankAccount(db.data, bill.payerUserId);
  sourceId = null;

  mountTopbar({ title: "Detail Transfer", backHref: "index.html" });
  hydrateIcons(document);

  document.getElementById("transfer-status").innerHTML = badgeFor(bill.status);
  document.getElementById("transfer-title").textContent = expense.title;
  document.getElementById("transfer-subtitle").textContent = `${group.name} · Bagian ${viewer.name}`;
  document.getElementById("transfer-payee").innerHTML = `
    ${avatarHtml(creditor?.name ?? "?", { size: "lg", user: creditor })}
    <div><p class="transfer-payee__name">${escapeHtml(creditor?.name ?? "Penerima")}</p><p class="transfer-payee__meta">Penanggung dana</p></div>`;
  document.getElementById("transfer-info").innerHTML = `
    <div class="transfer-info__row"><span>Bank</span><strong>${escapeHtml(destination?.bankName ?? "Belum diatur")}</strong></div>
    <div class="transfer-info__row"><span>Pemilik rekening</span><strong>${escapeHtml(destination?.accountHolder ?? creditor?.name ?? "—")}</strong></div>
    <div class="transfer-info__row"><span>Nomor rekening</span><strong>${escapeHtml(destination?.accountNumber ?? "—")}</strong></div>`;

  const nominal = formatIDR(bill.payableAmount);
  document.getElementById("nominal").textContent = nominal;
  document.getElementById("summary-to").textContent = `${creditor?.name ?? "Penerima"} · ${destination?.bankName ?? "—"}`;
  document.getElementById("summary-amount").textContent = nominal;
  renderSources();

  document.getElementById("copy-nominal").addEventListener("click", async () => {
    await navigator.clipboard?.writeText(String(bill.payableAmount));
    showToast("Nominal disalin.", { type: "success" });
  });
  document.getElementById("already-transfer").href = `upload.html?bill=${bill.id}`;
}

boot();
