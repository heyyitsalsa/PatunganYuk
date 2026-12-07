import "../../js/app.js";
import { getDb, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { confirmDialog } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { escapeHtml } from "../utils/dom.js";
import { userBankAccounts } from "../services/selectors.js";

let db;
let viewer;

function spaced(number) {
  return String(number ?? "").replace(/(\d{4})(?=\d)/g, "$1 ");
}

function render() {
  const accounts = userBankAccounts(db.data, viewer.id);
  const primary = accounts.find((account) => account.isPrimary) ?? accounts[0];
  const primaryHost = document.getElementById("primary-card");
  if (primary) {
    primaryHost.innerHTML = `<div class="bank-primary">
      <p class="bank-primary__label">Rekening utama</p>
      <p class="bank-primary__name">${escapeHtml(primary.bankName)}</p>
      <p class="bank-primary__number">${escapeHtml(spaced(primary.accountNumber))}</p>
      <p class="bank-primary__holder">a.n. ${escapeHtml(primary.accountHolder)}</p>
      <span class="bank-primary__icon">${iconSvg("credit-card", { size: 28 })}</span>
    </div>`;
  } else {
    primaryHost.innerHTML = "";
  }

  const host = document.getElementById("bank-list");
  if (!accounts.length) {
    host.innerHTML = `<div class="state state--empty">
      <div class="state__icon">${iconSvg("credit-card", { size: 30 })}</div>
      <h2 class="state__title">Belum ada rekening</h2>
      <p class="state__text">Tambahkan rekening bank atau e-wallet agar teman bisa transfer ke kamu.</p>
      <div class="state__actions"><a class="btn btn--primary btn--block" href="bank-account-form.html">Tambah rekening</a></div>
    </div>`;
    hydrateIcons(host);
    return;
  }

  host.innerHTML = accounts.map((account) => `
    <div class="bank-row ${account.isPrimary ? "is-primary" : ""}">
      <span class="bank-row__icon">${iconSvg("credit-card", { size: 20 })}</span>
      <span class="bank-row__body">
        <span class="bank-row__name">${escapeHtml(account.bankName)}</span>
        <span class="bank-row__meta">${escapeHtml(account.accountNumber)} · a.n. ${escapeHtml(account.accountHolder)}</span>
        ${account.isPrimary ? '<span class="bank-row__badge">Rekening utama</span>' : ""}
      </span>
      <span class="bank-row__actions">
        <button class="bank-row__action is-check" type="button" data-primary="${account.id}" aria-label="Jadikan rekening utama" ${account.isPrimary ? "disabled" : ""}>${iconSvg("check", { size: 16 })}</button>
        <a class="bank-row__action" href="bank-account-form.html?id=${account.id}" aria-label="Edit rekening">${iconSvg("edit", { size: 16 })}</a>
        <button class="bank-row__action is-danger" type="button" data-delete="${account.id}" aria-label="Hapus rekening">${iconSvg("trash", { size: 16 })}</button>
      </span>
    </div>`).join("");
  hydrateIcons(host);

  host.querySelectorAll("[data-primary]").forEach((button) => {
    button.addEventListener("click", () => {
      db.transaction((data) => {
        data.bank_accounts.filter((row) => row.userId === viewer.id).forEach((row) => { row.isPrimary = row.id === button.dataset.primary; });
      });
      showToast("Rekening utama diperbarui.", { type: "success" });
      render();
    });
  });

  host.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", async () => {
      const account = db.find("bank_accounts", button.dataset.delete);
      const confirmed = await confirmDialog({
        title: "Hapus rekening?",
        message: `Rekening ${account?.bankName ?? ""} akan dihapus dari profil. Riwayat pembayaran tetap aman.`,
        confirmLabel: "Hapus",
        danger: true,
      });
      if (!confirmed) return;
      db.transaction((data) => {
        const row = data.bank_accounts.find((accountRow) => accountRow.id === button.dataset.delete);
        if (row) row.deletedAt = new Date().toISOString();
        const remaining = data.bank_accounts.filter((accountRow) => accountRow.userId === viewer.id && !accountRow.deletedAt);
        if (remaining.length && !remaining.some((accountRow) => accountRow.isPrimary)) remaining[0].isPrimary = true;
      });
      showToast("Rekening dihapus.", { type: "info" });
      render();
    });
  });
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({
    title: "Kelola Rekening",
    backHref: "index.html",
    action: `<a class="btn btn--icon btn--icon--tint" href="bank-account-form.html" aria-label="Tambah rekening"><span data-icon="plus" data-icon-size="18"></span></a>`,
  });
  render();
}

boot();
