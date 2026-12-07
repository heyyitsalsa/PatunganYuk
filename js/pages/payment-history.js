import "../../js/app.js";
import { formatRelative, getDb, onDataChange, requireViewer, badgeFor } from "../core/app-data.js";
import { mountBottomNav, mountTopbar } from "../components/shell.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { escapeHtml } from "../utils/dom.js";
import { formatIDR, sum } from "../utils/money.js";
import { formatDateID } from "../utils/date.js";
import { mountRelativeTimes } from "../utils/time.js";

let db;
let viewer;
let expenses = [];
let groups = [];
let filterGroup = "";
let filterMonth = "";
let filterStatus = "";

const CATEGORY_ICON = { food: "utensils", shopping: "shopping-bag", transport: "car", stay: "house", activity: "compass", other: "receipt" };

function billStatus(expense) {
  const bill = db.data.expense_allocations.find((row) => {
    const member = db.data.members.find((m) => m.id === row.memberId);
    return row.expenseId === expense.id && member?.userId === viewer.id;
  });
  if (bill) return bill.status;
  if (expense.payerUserId === viewer.id) return "verified";
  return "unpaid";
}

function renderOptions() {
  const groupSelect = document.getElementById("filter-group");
  groupSelect.innerHTML = `<option value="">Semua grup</option>` + groups.map((group) => `<option value="${group.id}">${escapeHtml(group.name)}</option>`).join("");
  const months = [...new Set(expenses.map((expense) => expense.date.slice(0, 7)))].sort().reverse();
  document.getElementById("filter-month").innerHTML = `<option value="">Semua bulan</option>` + months.map((month) => {
    const date = new Date(`${month}-01T00:00:00`);
    return `<option value="${month}">${new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(date)}</option>`;
  }).join("");
}

function renderSummary() {
  const totalOut = sum(expenses.map((expense) => expense.totals?.total ?? 0));
  const totalIn = sum(db.data.payments.filter((payment) => payment.toUserId === viewer.id && payment.status === "verified").map((payment) => payment.amount));
  document.getElementById("history-out").textContent = formatIDR(totalOut);
  document.getElementById("history-in").textContent = formatIDR(totalIn);
}

function filteredExpenses() {
  return expenses.filter((expense) => {
    if (filterGroup && expense.groupId !== filterGroup) return false;
    if (filterMonth && !expense.date.startsWith(filterMonth)) return false;
    if (filterStatus && billStatus(expense) !== filterStatus) return false;
    return true;
  });
}

function render() {
  const host = document.getElementById("history-list");
  const rows = filteredExpenses().sort((a, b) => (a.date < b.date ? 1 : -1));
  if (!rows.length) {
    host.innerHTML = `<div class="history-empty card">
      <span class="state__icon">${iconSvg("history", { size: 30 })}</span>
      <h2 class="state__title">Belum ada riwayat</h2>
      <p class="state__text">Transaksi yang kamu ikuti akan muncul di sini.</p>
      <a class="btn btn--secondary btn--sm" href="../expenses/add.html">Tambah pengeluaran</a>
    </div>`;
    hydrateIcons(host);
    return;
  }
  const grouped = new Map();
  for (const expense of rows) {
    const key = expense.date.slice(0, 7);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(expense);
  }
  host.innerHTML = [...grouped.entries()].map(([month, list]) => {
    const date = new Date(`${month}-01T00:00:00`);
    const label = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(date).toUpperCase();
    return `<p class="history-month">${label}</p>${list.map((expense) => {
      const group = db.data.groups.find((row) => row.id === expense.groupId);
      const creator = db.data.users.find((user) => user.id === expense.createdBy);
      const payer = db.data.users.find((user) => user.id === expense.payerUserId);
      return `<button class="history-expense" type="button" data-expense="${expense.id}">
        <span class="history-expense__icon" data-category="${escapeHtml(expense.category ?? "other")}">${iconSvg(CATEGORY_ICON[expense.category] ?? "receipt", { size: 20 })}</span>
        <span class="history-expense__body">
          <span class="history-expense__group" style="background:${group?.color ?? "#16A36A"}1A;color:var(--color-ink-900)">${escapeHtml(group?.name ?? "Grup")}</span>
          <span class="history-expense__title">${escapeHtml(expense.title)}</span>
          <span class="history-expense__meta">Dibuat ${escapeHtml(creator?.name ?? "-")} · Ditalangi ${escapeHtml(payer?.name ?? "-")}</span>
          <span class="history-expense__meta">${formatDateID(expense.date)} · <time datetime="${escapeHtml(expense.createdAt)}" data-relative-time>${formatRelative(expense.createdAt, document.documentElement.lang)}</time></span>
        </span>
        <span class="history-expense__side"><span class="history-expense__amount">${formatIDR(expense.totals.total)}</span><span style="display:inline-flex;margin-top:4px">${badgeFor(billStatus(expense))}</span></span>
      </button>`;
    }).join("")}`;
  }).join("");
  hydrateIcons(host);
  mountRelativeTimes(host);
  host.querySelectorAll("[data-expense]").forEach((button) => {
    button.addEventListener("click", () => location.href = `../expenses/detail.html?id=${button.dataset.expense}`);
  });
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Riwayat", back: false });
  mountBottomNav({ active: "history", base: ".." });
  const load = () => {
    const memberGroupIds = new Set(db.data.members.filter((member) => member.userId === viewer.id && member.status === "active").map((member) => member.groupId));
    groups = db.data.groups.filter((group) => memberGroupIds.has(group.id));
    expenses = db.data.expenses.filter((expense) => memberGroupIds.has(expense.groupId) && !expense.deletedAt && expense.splitStatus === "final");
    renderOptions();
    document.getElementById("filter-group").value = filterGroup;
    document.getElementById("filter-month").value = filterMonth;
    document.getElementById("filter-status").value = filterStatus;
    renderSummary();
    render();
  };
  load();
  onDataChange(load);
  document.getElementById("filter-group").addEventListener("change", (event) => { filterGroup = event.target.value; render(); });
  document.getElementById("filter-month").addEventListener("change", (event) => { filterMonth = event.target.value; render(); });
  document.getElementById("filter-status").addEventListener("change", (event) => { filterStatus = event.target.value; render(); });
}

boot();
