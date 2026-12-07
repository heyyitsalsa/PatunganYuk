import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { userGroups } from "../services/selectors.js";
import { assignDraftGroup } from "../services/expense-draft.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { escapeHtml } from "../utils/dom.js";
import { groupAvatarClass, groupAvatarContent } from "../core/group-avatar.js";
import { formatIDR } from "../utils/money.js";
import { showToast } from "../components/toast.js";
import { confirmDialog } from "../components/modal.js";

let db;
let viewer;
let groups = [];
let selectedId = null;
let linkedExpense = null;

function renderSummary() {
  const selected = groups.find((group) => group.id === selectedId) ?? null;
  const title = document.getElementById("summary-title");
  const amount = document.getElementById("summary-amount");
  const status = document.getElementById("summary-status");
  const button = document.getElementById("group-continue");

  if (linkedExpense) {
    title.textContent = linkedExpense.title;
    amount.textContent = formatIDR(linkedExpense.totals?.total ?? 0);
  } else {
    title.textContent = "Pengeluaran baru";
    amount.textContent = "—";
  }
  status.textContent = selected
    ? `Akan dicatat di ${selected.name}`
    : "Belum ada grup yang dipilih";
  button.disabled = !selected;
}

function render() {
  const host = document.getElementById("group-list");
  document.getElementById("group-count").textContent = `${groups.length} grup tersedia`;
  if (!groups.length) {
    host.innerHTML = `<div class="state state--empty">
      <div class="state__icon">${iconSvg("users", { size: 32 })}</div>
      <h2 class="state__title">Belum ada grup aktif</h2>
      <p class="state__text">Buat grup terlebih dahulu sebelum menambahkan pengeluaran.</p>
      <div class="state__actions"><a class="btn btn--primary btn--block" href="../groups/create.html">Buat grup</a></div>
    </div>`;
    hydrateIcons(host);
    renderSummary();
    return;
  }

  host.innerHTML = groups.map((group) => `
    <button class="group-pick ${group.id === selectedId ? "is-selected" : ""}" type="button" data-group-id="${group.id}" role="radio" aria-checked="${group.id === selectedId}">
      <span class="group-pick__icon ${groupAvatarClass(group)}" data-group-avatar="${escapeHtml(group.id)}" style="--group-color:${group.color}">${groupAvatarContent(group, { iconSize: 24 })}</span>
      <span class="group-pick__body">
        <span class="group-pick__name">${escapeHtml(group.name)}</span>
        <span class="group-pick__meta">${group.memberCount} anggota · ${group.expenseCount} pengeluaran</span>
      </span>
      <span class="select-radio ${group.id === selectedId ? "is-selected" : ""}" aria-hidden="true"></span>
    </button>`).join("");
  hydrateIcons(host);
  host.querySelectorAll("[data-group-id]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedId = button.dataset.groupId;
      render();
    });
  });
  renderSummary();
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  const expenseId = query("expenseId");
  linkedExpense = expenseId ? db.find("expenses", expenseId) : null;
  const backHref = linkedExpense
    ? (linkedExpense.source === "ocr"
      ? `../expenses/ocr-review.html?id=${linkedExpense.id}`
      : `../expenses/manual.html?id=${linkedExpense.id}`)
    : "../home/index.html";
  mountTopbar({ title: "Pilih Grup Tujuan", backHref });
  hydrateIcons(document);
  if (linkedExpense?.splitStatus === "final") {
    location.replace(`../expenses/detail.html?id=${linkedExpense.id}`);
    return;
  }
  groups = userGroups(db.data, viewer.id, "active").map((group) => ({
    ...group,
    expenseCount: db.data.expenses.filter((expense) => expense.groupId === group.id && !expense.deletedAt).length,
  }));
  selectedId = groups.some((group) => group.id === linkedExpense?.groupId)
    ? linkedExpense.groupId
    : null;
  render();

  document.getElementById("group-continue").addEventListener("click", async () => {
    if (!selectedId) return;
    if (linkedExpense) {
      const changingGroup = linkedExpense.groupId && linkedExpense.groupId !== selectedId;
      const hasSplitDraft = db.data.split_drafts.some(
        (row) => row.expenseId === linkedExpense.id && row.userId === viewer.id,
      );
      if (changingGroup && hasSplitDraft) {
        const confirmed = await confirmDialog({
          title: "Ganti grup tujuan?",
          message: "Pembagian yang sudah diatur akan dikosongkan karena anggota grup berbeda.",
          confirmLabel: "Ganti grup",
        });
        if (!confirmed) return;
      }
      try {
        assignDraftGroup(db, { expenseId: linkedExpense.id, groupId: selectedId, viewerId: viewer.id });
        location.href = `../split-bill/setup.html?expenseId=${linkedExpense.id}`;
      } catch (error) {
        showToast(error.message ?? "Gagal memilih grup.", { type: "danger" });
      }
      return;
    }
    location.href = `add.html?groupId=${selectedId}`;
  });
}

boot();
