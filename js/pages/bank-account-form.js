import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { createId } from "../utils/id.js";
import { validateAccountNumber } from "../utils/validation.js";

let db;
let viewer;
let accountId;
let account;

function updateDigits() {
  const input = document.getElementById("bank-number");
  const digits = input.value.replace(/\D/g, "");
  input.value = digits;
  document.getElementById("bank-digit-hint").textContent = `${digits.length} digit · ${digits.length >= 6 ? "format valid" : "minimal 6 digit"}`;
}

async function save(event) {
  event.preventDefault();
  const error = document.querySelector("[data-form-error]");
  const holder = document.getElementById("bank-holder").value.trim();
  const [bankCode, bankName] = document.getElementById("bank-name").value.split("|");
  const number = document.getElementById("bank-number").value.replace(/\D/g, "");
  const isPrimary = document.getElementById("bank-primary").checked;
  try {
    if (holder.length < 2) throw new Error("Nama pemilik rekening wajib diisi.");
    const check = validateAccountNumber(number);
    if (!check.ok) throw new Error(check.message);
    const now = new Date().toISOString();
    db.transaction((data) => {
      const hasAccounts = data.bank_accounts.some((row) => row.userId === viewer.id && !row.deletedAt);
      if (isPrimary || !hasAccounts) {
        data.bank_accounts.filter((row) => row.userId === viewer.id).forEach((row) => { row.isPrimary = false; });
      }
      if (accountId) {
        const row = data.bank_accounts.find((item) => item.id === accountId);
        Object.assign(row, { bankCode, bankName, accountNumber: number, accountHolder: holder, isPrimary: isPrimary || !hasAccounts, updatedAt: now });
      } else {
        data.bank_accounts.push({
          id: createId("bnk"),
          userId: viewer.id,
          bankCode,
          bankName,
          accountNumber: number,
          accountHolder: holder,
          isPrimary: isPrimary || !hasAccounts,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        });
      }
    });
    showToast("Rekening berhasil disimpan.", { type: "success" });
    setTimeout(() => location.href = "bank-accounts.html", 400);
  } catch (err) {
    error.textContent = err.message;
    error.classList.add("is-visible");
  }
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  accountId = query("id");
  account = accountId ? db.find("bank_accounts", accountId) : null;
  mountTopbar({ title: account ? "Edit Rekening" : "Tambah Rekening", backHref: "bank-accounts.html" });
  document.getElementById("bank-holder").value = account?.accountHolder ?? viewer.name;
  if (account) {
    document.getElementById("bank-name").value = `${account.bankCode}|${account.bankName}`;
    document.getElementById("bank-number").value = account.accountNumber;
    document.getElementById("bank-primary").checked = account.isPrimary;
  }
  updateDigits();
  document.getElementById("bank-number").addEventListener("input", updateDigits);
  document.getElementById("bank-form").addEventListener("submit", save);
}

boot();
